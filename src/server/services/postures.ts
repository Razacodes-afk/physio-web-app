import { db } from "@/lib/db";
import { deleteImage, saveImage } from "@/lib/storage";
import { postureSchema, type PostureInput } from "@/lib/validations/posture";
import { audit, diffRecords } from "./audit";

export async function createPosture(
  input: PostureInput,
  image?: File | null,
) {
  const parsed = postureSchema.parse(input);
  if (!image) throw new Error("An image is required for a posture");

  const saved = await saveImage(image, "postures");
  const posture = await db.posture.create({
    data: {
      title: parsed.title,
      category: parsed.category,
      imagePath: saved.url,
      description: parsed.description || null,
      steps: parsed.steps,
      defaultReps: parsed.defaultReps ?? null,
      defaultSets: parsed.defaultSets ?? null,
      defaultHoldSecs: parsed.defaultHoldSecs ?? null,
      precautions: parsed.precautions || null,
      shortInstruction: parsed.shortInstruction || null,
      shortInstructionUr: parsed.shortInstructionUr || null,
    },
  });
  await audit("Posture", posture.id, "CREATE", { title: posture.title });
  return posture;
}

export async function updatePosture(
  id: string,
  input: PostureInput,
  image?: File | null,
) {
  const parsed = postureSchema.parse(input);
  const prev = await db.posture.findUnique({ where: { id } });
  if (!prev) throw new Error("Posture not found");

  let imagePath = prev.imagePath;
  if (image) {
    const saved = await saveImage(image, "postures");
    await deleteImage(prev.imagePath);
    imagePath = saved.url;
  }

  const next = await db.posture.update({
    where: { id },
    data: {
      title: parsed.title,
      category: parsed.category,
      imagePath,
      description: parsed.description || null,
      steps: parsed.steps,
      defaultReps: parsed.defaultReps ?? null,
      defaultSets: parsed.defaultSets ?? null,
      defaultHoldSecs: parsed.defaultHoldSecs ?? null,
      precautions: parsed.precautions || null,
      shortInstruction: parsed.shortInstruction || null,
      shortInstructionUr: parsed.shortInstructionUr || null,
    },
  });
  await audit("Posture", id, "UPDATE", diffRecords(prev, next));
  return next;
}

export async function listPostures(opts: {
  q?: string;
  category?: string;
  includeInactive?: boolean;
} = {}) {
  const { q = "", category = "", includeInactive = false } = opts;
  return db.posture.findMany({
    where: {
      isActive: includeInactive ? undefined : true,
      category: category ? { contains: category } : undefined,
      OR: q
        ? [
            { title: { contains: q } },
            { description: { contains: q } },
          ]
        : undefined,
    },
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });
}

export async function getPosture(id: string) {
  return db.posture.findUnique({ where: { id } });
}

/** Count of sessions using a posture (FR-L3: used => deactivate only). */
export async function postureUsage(id: string) {
  return db.sessionPosture.count({ where: { postureId: id } });
}

export async function deactivatePosture(id: string) {
  const p = await db.posture.update({
    where: { id },
    data: { isActive: false },
  });
  await audit("Posture", id, "UPDATE", { isActive: false });
  return p;
}

export async function activatePosture(id: string) {
  const p = await db.posture.update({
    where: { id },
    data: { isActive: true },
  });
  await audit("Posture", id, "UPDATE", { isActive: true });
  return p;
}

/** Delete only if never used; otherwise force deactivation (FR-L3). */
export async function deletePosture(id: string) {
  const usage = await postureUsage(id);
  if (usage > 0) {
    await deactivatePosture(id);
    return { deleted: false, deactivated: true };
  }
  const p = await db.posture.findUnique({ where: { id } });
  await db.posture.delete({ where: { id } });
  if (p) await deleteImage(p.imagePath);
  await audit("Posture", id, "DELETE", { title: p?.title });
  return { deleted: true, deactivated: false };
}