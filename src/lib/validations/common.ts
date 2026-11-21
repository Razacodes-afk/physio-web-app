import { z } from "zod";

/**
 * Shared Zod helpers. HTML forms submit "" for empty inputs, and Prisma
 * returns null for empty nullable columns.
 *
 * Order matters: null and "" are matched FIRST, before any coercion.
 * z.coerce.number() would turn "" into 0, which would silently store
 * 0 reps / 0 age / 0 pain score instead of "not set". Matching the empty
 * literals first normalises an empty field to undefined (stored as NULL).
 */
export function emptyable<T extends z.ZodTypeAny>(schema: T) {
  return z
    .union([z.null(), z.literal(""), schema])
    .optional()
    .transform((v) => (v === "" || v === null ? undefined : v));
}

/** Accepts an ISO/date string, a Date, "" or null; outputs a Date | undefined. */
export const dateOrUndefined = z
  .union([
    z.null(),
    z.literal(""),
    z.date(),
    z
      .string()
      .refine((s) => !isNaN(new Date(s).getTime()), { message: "Invalid date" }),
  ])
  .optional()
  .transform((v) => {
    if (v === "" || v == null) return undefined;
    return v instanceof Date ? v : new Date(v);
  });
/** Accepts a string, "" or null; outputs a string | undefined. */
export const stringOrUndefined = emptyable(z.string().trim());
