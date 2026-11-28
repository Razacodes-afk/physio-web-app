import { z } from "zod";
import { dateOrUndefined, emptyable } from "./common";

/** A posture picked for a session (FR-S3). */
export const sessionPostureSchema = z.object({
  postureId: z.string().min(1),
  reps: emptyable(z.coerce.number().int().min(0).max(9999)),
  repsUnit: emptyable(z.string().trim().max(20)),
  sets: emptyable(z.coerce.number().int().min(0).max(999)),
  holdSecs: emptyable(z.coerce.number().int().min(0).max(9999)),
  timesPerDay: emptyable(z.coerce.number().int().min(0).max(99)),
  frequency: emptyable(z.string().trim().max(60)),
  note: emptyable(z.string().trim().max(200)),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

export const MAX_POSTURES_PER_SESSION = 12;

function isFutureDate(val: unknown): boolean {
  if (!val) return true;
  let picked: Date;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return false;
    picked = new Date(val.getFullYear(), val.getMonth(), val.getDate());
  } else if (typeof val === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(val.trim());
    if (!m) return false;
    picked = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  } else {
    return false;
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return picked.getTime() > today.getTime();
}

export const sessionSchema = z
  .object({
    patientId: z.string().min(1, "Patient is required"),
    id: z.string().optional(),
    date: z
      .string()
      .refine((s) => !isNaN(new Date(s).getTime()), { message: "Date is required" }),
    chiefComplaint: emptyable(z.string().trim().max(500)),
    painScore: emptyable(z.coerce.number().int().min(0).max(10)),
    prescription: emptyable(z.string().trim().max(4000)),
    adviceLine: emptyable(z.string().trim().max(200)),
    nextVisitDate: dateOrUndefined,
    fee: z.coerce.number().int().min(0).max(1000000),
    discount: z.coerce.number().int().min(0).max(1000000).default(0),
    isPaid: z.coerce.boolean().default(false),
    postures: z
      .array(sessionPostureSchema)
      .min(1, "Select at least one posture")
      .max(
        MAX_POSTURES_PER_SESSION,
        `Select at most ${MAX_POSTURES_PER_SESSION} postures`,
      ),
  })
  .refine((data) => data.discount <= data.fee, {
    message: "Discount cannot be greater than the fee",
    path: ["discount"],
  })
  .refine((data) => Boolean(data.id) || isFutureDate(data.nextVisitDate), {
    message: "Next visit date must be a future date",
    path: ["nextVisitDate"],
  });

export type SessionInput = z.infer<typeof sessionSchema>;
export type SessionPostureInput = z.infer<typeof sessionPostureSchema>;