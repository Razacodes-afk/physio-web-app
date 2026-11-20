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

export const postureSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(120),
  category: z.enum(POSTURE_CATEGORIES, { message: "Pick a category" }),
  description: emptyable(z.string().trim().max(1000)),
  steps: z.string().trim().min(1, "At least one step is required").max(4000),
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
