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

export const MAX_POSTURES_PER_SESSION = 10;

export const sessionSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  id: z.string().optional(),
  date: z
    .string()
    .refine((s) => !isNaN(new Date(s).getTime()), { message: "Date is required" }),
  chiefComplaint: emptyable(z.string().trim().max(500)),
  painScore: emptyable(z.coerce.number().int().min(0).max(10)),
  assessment: emptyable(z.string().trim().max(4000)),
  diagnosis: emptyable(z.string().trim().max(500)),
  treatmentGiven: emptyable(z.string().trim().max(4000)),
  prescription: emptyable(z.string().trim().max(4000)),
  adviceLine: emptyable(z.string().trim().max(200)),
  nextVisitDate: dateOrUndefined,
  fee: z.coerce.number().int().min(0).max(1000000),
  isPaid: z.coerce.boolean().default(false),
  postures: z
    .array(sessionPostureSchema)
    .min(1, "Select at least one posture")
    .max(MAX_POSTURES_PER_SESSION, "Select at most 10 postures"),
});

export type SessionInput = z.infer<typeof sessionSchema>;
export type SessionPostureInput = z.infer<typeof sessionPostureSchema>;