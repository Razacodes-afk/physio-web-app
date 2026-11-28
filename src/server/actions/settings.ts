"use server";

import { revalidatePath } from "next/cache";
import { settingsSchema } from "@/lib/validations/settings";
import { getSettings, updateSettings } from "@/server/services/settings";
import { saveImage, deleteImage } from "@/lib/storage";
import { fail, ok, type ActionResult } from "./types";

export async function updateSettingsAction(
  formData: FormData,
): Promise<ActionResult<unknown>> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success)
    return fail(parsed.error.issues[0]?.message ?? "Invalid settings");
  try {
    const s = await updateSettings(parsed.data);
    revalidatePath("/settings");
    revalidatePath("/");
    revalidatePath("/sessions");
    return ok(s);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not save settings");
  }
}

export async function updateLogo(formData: FormData): Promise<ActionResult<unknown>> {
  const logo = formData.get("logo") instanceof File ? (formData.get("logo") as File) : null;
  if (!logo || logo.size === 0) return fail("Choose a logo file");
  try {
    const saved = await saveImage(logo, "logos");
    const prev = await getSettings();
    if (prev.logoPath) await deleteImage(prev.logoPath);
    const s = await updateSettings({
      ...prev,
      discountType: prev.discountType === "percentage" ? "percentage" : "cash",
      logoPath: saved.url,
    });
    revalidatePath("/settings");
    revalidatePath("/");
    return ok(s);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not save logo");
  }
}