import { db } from "@/lib/db";
import { settingsSchema, type SettingsInput } from "@/lib/validations/settings";
import { audit, diffRecords } from "./audit";

/**
 * Settings is a single-row table. getSettings() auto-creates it on first run
 * so the app is usable immediately (FR-ST1, FR-ST4: applied instantly, no
 * restart needed because we read it per-request).
 */
export async function getSettings() {
  let row = await db.settings.findUnique({ where: { id: 1 } });
  if (!row) {
    row = await db.settings.create({
      data: {
        id: 1,
        businessName: "PhysioCare Clinic",
        doctorName: "Dr. A. Khan",
        sessionPrice: 0,
        currency: "PKR",
      },
    });
  }
  return row;
}

export async function updateSettings(input: SettingsInput) {
  const parsed = settingsSchema.parse(input);
  const prev = await getSettings();

  const next = await db.settings.update({
    where: { id: 1 },
    data: {
      ...parsed,
      socialLinks: parsed.socialLinks || null,
      qualifications: parsed.qualifications || null,
      phone: parsed.phone || null,
      whatsapp: parsed.whatsapp || null,
      email: parsed.email || null,
      address: parsed.address || null,
      website: parsed.website || null,
      printTagline: parsed.printTagline || null,
      printFooterText: parsed.printFooterText || null,
      showQrOnPrint: parsed.showQrOnPrint ?? true,
    },
  });

  await audit("Settings", "1", "UPDATE", diffRecords(prev , next));
  return next;
}

/** Validate that socialLinks is a JSON object string when present. */
export function parseSocialLinks(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}
