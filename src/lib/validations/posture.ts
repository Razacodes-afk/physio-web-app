import { z } from "zod";
import { emptyable } from "./common";

export const POSTURE_CATEGORIES = [
  "neck",
  "back",
  "shoulder",
  "knee",
  "hip",
  "core",
  "ankle",
  "wrist",
  "balance",
  "stretch",
] as const;

export type PostureCategory = (typeof POSTURE_CATEGORIES)[number];

const CATEGORY_SET = new Set<string>(POSTURE_CATEGORIES);

/** Parse a stored comma-separated category string into valid category names. */
export function parsePostureCategories(raw: string | null | undefined): PostureCategory[] {
  if (!raw) return [];
  const seen = new Set<PostureCategory>();
  for (const part of raw.split(",")) {
    const clean = part.trim().toLowerCase();
    if (CATEGORY_SET.has(clean)) {
      seen.add(clean as PostureCategory);
    }
  }
  return Array.from(seen);
}

export const postureSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(120),
  category: z
    .string()
    .trim()
    .transform((val) => parsePostureCategories(val))
    .refine((arr) => arr.length > 0, { message: "Pick at least one category" })
    .transform((arr) => arr.join(",")),
  description: emptyable(z.string().trim().max(1000)),
  steps: z.string().trim().max(4000).optional().default(""),
  defaultReps: emptyable(z.coerce.number().int().min(0).max(9999)),
  defaultSets: emptyable(z.coerce.number().int().min(0).max(999)),
  defaultHoldSecs: emptyable(z.coerce.number().int().min(0).max(9999)),
  precautions: emptyable(z.string().trim().max(1000)),
  shortInstruction: emptyable(
    z
      .string()
      .trim()
      .max(70, "Short instruction must be 70 characters or fewer"),
  ),
  shortInstructionUr: emptyable(
    z.string().trim().max(120, "Urdu instruction must be 120 characters or fewer"),
  ),
});

export type PostureInput = z.infer<typeof postureSchema>;