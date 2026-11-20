import { createHash } from "crypto";
import { mkdir, readFile, rm, stat, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";

/**
 * lib/storage.ts — image storage driver.
 *
 * v1 uses the local driver (STORAGE_DRIVER=local). To move online, swap this
 * module's implementation for S3/Cloudinary and nothing else changes.
 */

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "./uploads";
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB upload cap (FR-L2)
const MAX_OUTPUT_BYTES = 300 * 1024; // WebP output must stay <= 300 KB (NFR-P5)
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export class StorageError extends Error {}

function resolveUploadRoot(): string {
  return path.resolve(process.cwd(), UPLOAD_DIR);
}

async function ensureDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true });
}

async function fileSize(p: string): Promise<number> {
  const s = await stat(p);
  return s.size;
}

/** Convert an uploaded image to WebP, capped at MAX_OUTPUT_BYTES. */
async function toWebP(buffer: Buffer): Promise<Buffer> {
  let quality = 82;
  let out = await sharp(buffer)
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality, effort: 6 })
    .toBuffer();

  while (out.length > MAX_OUTPUT_BYTES && quality > 20) {
    quality -= 8;
    out = await sharp(buffer)
      .resize({ width: 1000, withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toBuffer();
  }
  return out;
}

export interface SaveImageResult {
  /** Public URL path, e.g. /uploads/postures/abc123.webp */
  url: string;
  /** Absolute path on disk (local driver). */
  diskPath: string;
  size: number;
}

export async function saveImage(
  file: File,
  subdir: "postures" | "logos",
): Promise<SaveImageResult> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new StorageError("Only JPG, PNG or WebP images are allowed.");
  }
  if (file.size > MAX_BYTES) {
    throw new StorageError("Image must be 10 MB or smaller.");
  }

  const raw = Buffer.from(await file.arrayBuffer());
  const webp = await toWebP(raw);

  const hash = createHash("sha1")
    .update(raw)
    .update(Date.now().toString())
    .digest("hex")
    .slice(0, 12);
  const fileName = `${hash}.webp`;
  const dir = path.resolve(resolveUploadRoot(), subdir);
  await ensureDir(dir);
  const diskPath = path.join(dir, fileName);

  await writeFile(diskPath, webp);
  return { url: `/uploads/${subdir}/${fileName}`, diskPath, size: webp.length };
}

/** Delete an image by its public URL. No-ops for missing/foreign paths. */
export async function deleteImage(url: string | null | undefined): Promise<void> {
  if (!url || !url.startsWith("/uploads/")) return;
  const diskPath = path.resolve(process.cwd(), `.${url}`);
  try {
    await rm(diskPath, { force: true });
  } catch {
    // best effort
  }
}

export async function readImage(url: string): Promise<Buffer | null> {
  if (!url.startsWith("/uploads/")) return null;
  const diskPath = path.resolve(process.cwd(), `.${url}`);
  try {
    return await readFile(diskPath);
  } catch {
    return null;
  }
}

export async function uploadDirExists(): Promise<boolean> {
  try {
    await stat(resolveUploadRoot());
    return true;
  } catch {
    return false;
  }
}
