import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "crypto";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "fs/promises";
import path from "path";
import os from "os";
import archiver from "archiver";
import AdmZip from "adm-zip";
import cron from "node-cron";

/** Daily 02:00 backup + 30-day prune (NFR-R3). Started from instrumentation.ts. */
export function scheduleBackups(): void {
  cron.schedule("0 2 * * *", async () => {
    try {
      await createBackup();
      await pruneOldBackups(30);
    } catch (e) {
      console.error("[backup] scheduled backup failed", e);
    }
  });
}

/**
 * Backup service (FR-ST5, NFR-R3/R5).
 * Produces an AES-256-GCM encrypted zip of the SQLite DB + uploads/ folder.
 */

const BACKUP_DIR = process.env.BACKUP_DIR ?? "./backups";
const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "./uploads";

/**
 * DATABASE_URL is "file:../data/clinic.db" (relative to prisma/schema.prisma),
 * which resolves to <project-root>/data/clinic.db. Normalise both the "file:"
 * scheme and the "../" hop so we can resolve it from the project root.
 */
const DB_PATH = (process.env.DATABASE_URL ?? "file:../data/clinic.db")
  .replace(/^file:/, "")
  .replace(/^\.\.\//, "");

const KEY_LEN = 32;
const SALT_LEN = 16;
const IV_LEN = 12;
const TAG_LEN = 16;

function deriveKey(password: string, salt: Buffer): Buffer {
  return scryptSync(password, salt, KEY_LEN);
}

export function encryptBuffer(data: Buffer, password: string): Buffer {
  const salt = randomBytes(SALT_LEN);
  const iv = randomBytes(IV_LEN);
  const key = deriveKey(password, salt);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([salt, iv, tag, enc]);
}

export function decryptBuffer(buf: Buffer, password: string): Buffer {
  const salt = buf.subarray(0, SALT_LEN);
  const iv = buf.subarray(SALT_LEN, SALT_LEN + IV_LEN);
  const tag = buf.subarray(SALT_LEN + IV_LEN, SALT_LEN + IV_LEN + TAG_LEN);
  const enc = buf.subarray(SALT_LEN + IV_LEN + TAG_LEN);
  const key = deriveKey(password, salt);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]);
}

function resolveBackupDir(): string {
  return path.resolve(process.cwd(), BACKUP_DIR);
}

function resolveDbPath(): string {
  return path.resolve(process.cwd(), DB_PATH);
}

function resolveUploadDir(): string {
  return path.resolve(process.cwd(), UPLOAD_DIR);
}

/** Zip db + uploads into a single in-memory buffer. */
async function buildArchive(): Promise<Buffer> {
  const chunks: Buffer[] = [];
  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.on("data", (c: Buffer) => chunks.push(c));
  archive.on("error", (e: Error) => {
    throw e;
  });

  archive.file(resolveDbPath(), { name: "clinic.db" });
  archive.directory(resolveUploadDir(), "uploads", undefined);
  await archive.finalize();
  return Buffer.concat(chunks);
}

export interface BackupInfo {
  name: string;
  path: string;
  size: number;
  createdAt: Date;
}

export async function createBackup(): Promise<BackupInfo> {
  const password = process.env.BACKUP_PASSWORD;
  if (!password) throw new Error("BACKUP_PASSWORD is not set");

  await mkdir(resolveBackupDir(), { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const name = `clinic-backup-${stamp}.zip.enc`;
  const outPath = path.join(resolveBackupDir(), name);

  const archive = await buildArchive();
  const encrypted = encryptBuffer(archive, password);
  await writeFile(outPath, encrypted);

  const info = await stat(outPath);
  return { name, path: outPath, size: info.size, createdAt: new Date() };
}

export async function listBackups(): Promise<BackupInfo[]> {
  await mkdir(resolveBackupDir(), { recursive: true });
  const files = await readdir(resolveBackupDir());
  const infos: BackupInfo[] = [];
  for (const f of files.filter((f) => f.endsWith(".zip.enc"))) {
    const p = path.join(resolveBackupDir(), f);
    const s = await stat(p);
    infos.push({ name: f, path: p, size: s.size, createdAt: s.mtime });
  }
  return infos.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getLastBackupTime(): Promise<Date | null> {
  const backups = await listBackups();
  return backups[0]?.createdAt ?? null;
}

export async function deleteBackup(name: string): Promise<void> {
  const p = path.join(resolveBackupDir(), name);
  await rm(p, { force: true });
}

/**
 * Restore from an encrypted backup. Writes DB + uploads into place.
 * IMPORTANT: the app must be restarted afterwards so Prisma reopens the DB.
 */
export async function restoreBackup(backupPath: string): Promise<{ db: boolean; uploads: number }> {
  const password = process.env.BACKUP_PASSWORD;
  if (!password) throw new Error("BACKUP_PASSWORD is not set");

  const enc = await readFile(backupPath);
  const zipBytes = decryptBuffer(enc, password);

  const tmp = await mkdtemp(path.join(os.tmpdir(), "clinic-restore-"));
  const zipPath = path.join(tmp, "restore.zip");
  await writeFile(zipPath, zipBytes);

  const zip = new AdmZip(zipPath);
  zip.extractAllTo(tmp, true);

  const dbSrc = path.join(tmp, "clinic.db");
  await copyFile(dbSrc, resolveDbPath());

  const uploadsSrc = path.join(tmp, "uploads");
  let count = 0;
  try {
    await copyDirRecursive(uploadsSrc, resolveUploadDir());
    count = await countFiles(uploadsSrc);
  } catch {
    count = 0;
  }

  await rm(tmp, { recursive: true, force: true });
  return { db: true, uploads: count };
}

async function copyDirRecursive(src: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true });
  for (const entry of await readdir(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDirRecursive(s, d);
    } else {
      await copyFile(s, d);
    }
  }
}

async function countFiles(dir: string): Promise<number> {
  let n = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) n += await countFiles(path.join(dir, entry.name));
    else n += 1;
  }
  return n;
}

/** Delete backups older than `keepDays` (default 30) — RPO housekeeping. */
export async function pruneOldBackups(keepDays = 30): Promise<number> {
  const cutoff = Date.now() - keepDays * 24 * 60 * 60 * 1000;
  let removed = 0;
  for (const b of await listBackups()) {
    if (b.createdAt.getTime() < cutoff) {
      await deleteBackup(b.name);
      removed += 1;
    }
  }
  return removed;
}
