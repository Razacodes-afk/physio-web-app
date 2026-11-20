import { z } from "zod";
import { dateOrUndefined, emptyable } from "./common";

export const GENDERS = ["male", "female", "other"] as const;

export const patientSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  gender: emptyable(z.enum(GENDERS)),
  dateOfBirth: dateOrUndefined,
  age: emptyable(z.coerce.number().int().min(0).max(150)),
  phone: emptyable(z.string().trim().max(30)),
  address: emptyable(z.string().trim().max(300)),
  occupation: emptyable(z.string().trim().max(120)),
  medicalHistory: emptyable(z.string().trim().max(2000)),
  notes: emptyable(z.string().trim().max(2000)),
});

export type PatientInput = z.infer<typeof patientSchema>;
