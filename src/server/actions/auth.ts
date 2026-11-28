"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/auth";
import { saveImage } from "@/lib/storage";
import { getSettings, updateSettings } from "@/server/services/settings";
import {
  setupUser,
  changePassword,
  updateUsername,
} from "@/server/services/auth";
import { changePasswordSchema } from "@/lib/validations/settings";
import { fail, ok, type ActionResult } from "./types";

const updateUsernameSchema = z.object({
  newUsername: z.string().trim().min(3, "Username must be at least 3 characters"),
  currentPassword: z.string().min(1, "Current password is required"),
});

export async function setupAccount(
  formData: FormData,
): Promise<ActionResult<string>> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  const businessName = String(formData.get("businessName") ?? "").trim();
  const doctorName = String(formData.get("doctorName") ?? "").trim();
  const logo = formData.get("logo") instanceof File ? (formData.get("logo") as File) : null;

  if (!username || username.length < 3)
    return fail("Username must be at least 3 characters");
  if (password.length < 8)
    return fail("Password must be at least 8 characters");
  if (password !== confirm) return fail("Passwords do not match");
  if (!businessName) return fail("Business name is required");
  if (!doctorName) return fail("Doctor name is required");

  try {
    const user = await setupUser(username, password);

    let logoPath: string | null = null;
    if (logo && logo.size > 0) {
      const saved = await saveImage(logo, "logos");
      logoPath = saved.url;
    }

    const settings = await getSettings();
    await updateSettings({
      ...settings,
      discountType: settings.discountType === "percentage" ? "percentage" : "cash",
      businessName,
      doctorName,
      logoPath: logoPath ?? settings.logoPath ?? "",
    });

    revalidatePath("/setup");
    revalidatePath("/");
    return ok(user.username);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Setup failed");
  }
}

export async function changePasswordAction(
  formData: FormData,
): Promise<ActionResult<string>> {
  const parsed = changePasswordSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success)
    return fail(parsed.error.issues[0]?.message ?? "Invalid password data");

  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return fail("Not signed in");
    await changePassword(
      session.user.id,
      parsed.data.currentPassword,
      parsed.data.newPassword,
    );
    revalidatePath("/settings");
    return ok("changed");
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not change password");
  }
}

export async function updateUsernameAction(
  formData: FormData,
): Promise<ActionResult<string>> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return fail("Not signed in");

  const parsed = updateUsernameSchema.safeParse({
    newUsername: String(formData.get("newUsername") ?? ""),
    currentPassword: String(formData.get("currentPassword") ?? ""),
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid data");
  }

  const { newUsername, currentPassword } = parsed.data;

  try {
    await updateUsername(session.user.id, newUsername, currentPassword);
    revalidatePath("/settings");
    revalidatePath("/");
    return ok("Username updated.");
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to update username");
  }
}