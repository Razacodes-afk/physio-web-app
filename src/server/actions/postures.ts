"use server";

import { revalidatePath } from "next/cache";
import { postureSchema } from "@/lib/validations/posture";
import {
  createPosture,
  updatePosture,
  listPostures,
  getPosture,
  deactivatePosture,
  activatePosture,
  deletePosture,
  postureUsage,
} from "@/server/services/postures";
import { fail, ok, type ActionResult } from "./types";

function extractFields(formData: FormData): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) {
    if (k !== "image" && typeof v === "string") raw[k] = v;
  }
  return raw;
}

/** An unchosen file input arrives as an empty File: treat that as "no image". */
function extractImage(formData: FormData): File | null {
  const f = formData.get("image");
  return f instanceof File && f.size > 0 ? f : null;
}

export async function addPosture(
  formData: FormData,
): Promise<ActionResult<unknown>> {
  const image = extractImage(formData);
  const parsed = postureSchema.safeParse(extractFields(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid posture data");
  try {
    const posture = await createPosture(parsed.data, image);
    revalidatePath("/postures");
    return ok(posture);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not save posture");
  }
}

export async function editPosture(
  id: string,
  formData: FormData,
): Promise<ActionResult<unknown>> {
  const image = extractImage(formData);
  const parsed = postureSchema.safeParse(extractFields(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid posture data");
  try {
    const posture = await updatePosture(id, parsed.data, image);
    revalidatePath("/postures");
    revalidatePath(`/postures/${id}/edit`);
    return ok(posture);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not update posture");
  }
}

export async function deactivatePostureAction(id: string): Promise<ActionResult<unknown>> {
  try {
    const p = await deactivatePosture(id);
    revalidatePath("/postures");
    return ok(p);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not deactivate posture");
  }
}

export async function activatePostureAction(id: string): Promise<ActionResult<unknown>> {
  try {
    const p = await activatePosture(id);
    revalidatePath("/postures");
    return ok(p);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not activate posture");
  }
}

export async function deletePostureAction(id: string): Promise<ActionResult<unknown>> {
  try {
    const res = await deletePosture(id);
    revalidatePath("/postures");
    return ok(res);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not delete posture");
  }
}

export async function getPostures(opts: {
  q?: string;
  category?: string;
  includeInactive?: boolean;
} = {}) {
  return listPostures(opts);
}

export async function getPostureById(id: string) {
  return getPosture(id);
}

export async function getPostureUsage(id: string) {
  return postureUsage(id);
}
