"use server";

import { revalidatePath } from "next/cache";
import { patientSchema } from "@/lib/validations/patient";
import {
  createPatient,
  listPatients,
  getPatient,
  updatePatient,
  softDeletePatient,
  purgeOldDeletedPatients,
  restorePatient as restorePatientService,
} from "@/server/services/patients";
import { fail, ok, type ActionResult } from "./types";

export async function addPatient(formData: FormData): Promise<ActionResult<unknown>> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = patientSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid patient data");
  try {
    const patient = await createPatient(parsed.data);
    revalidatePath("/patients");
    return ok(patient);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not save patient");
  }
}

export async function editPatient(
  id: string,
  formData: FormData,
): Promise<ActionResult<unknown>> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = patientSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid patient data");
  try {
    const patient = await updatePatient(id, parsed.data);
    revalidatePath(`/patients/${id}`);
    revalidatePath("/patients");
    return ok(patient);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not update patient");
  }
}

export async function deletePatient(id: string): Promise<ActionResult<unknown>> {
  try {
    await softDeletePatient(id);
    revalidatePath("/patients");
    return ok({ deleted: true });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not delete patient");
  }
}

export async function restorePatient(id: string): Promise<ActionResult<unknown>> {
  try {
    await restorePatientService(id);
    revalidatePath("/patients");
    return ok({ restored: true });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not restore patient");
  }
}

export async function getPatients(opts: {
  q?: string;
  page?: number;
  pageSize?: number;
  includeDeleted?: boolean;
  deletedOnly?: boolean;
}) {
  return listPatients(opts);
}

export async function getPatientById(id: string) {
  return getPatient(id);
}

export async function purgeDeletedPatients() {
  return purgeOldDeletedPatients();
}
