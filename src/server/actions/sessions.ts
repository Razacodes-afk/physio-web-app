"use server";

import { revalidatePath } from "next/cache";
import { sessionSchema } from "@/lib/validations/session";
import {
  createSession,
  updateSession,
  setSessionPaid,
  getSession,
  listSessions,
  getPreviousSession,
  peekNextSessionNo,
  getPrintData,
} from "@/server/services/sessions";
import { fail, ok, type ActionResult } from "./types";

/**
 * Adds a new session with the provided form data
 * @param formData - The form data containing session information
 * @returns A promise that resolves to an action result containing the created session or an error message
 */
export async function addSession(
  formData: FormData,
): Promise<ActionResult<unknown>> {
  // Convert form data entries to a raw object
  const raw = Object.fromEntries(formData.entries());
  // Postures arrive as repeated keys; rebuild the array.
  const postures = buildPostures(formData);
  const parsed = sessionSchema.safeParse({ ...raw, postures });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid session data");
  try {
    const session = await createSession(parsed.data);
    revalidatePath(`/patients/${parsed.data.patientId}`);
    return ok(session);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not save session");
  }
}

export async function editSession(
  id: string,
  formData: FormData,
): Promise<ActionResult<unknown>> {
  const raw = Object.fromEntries(formData.entries());
  const postures = buildPostures(formData);
  const parsed = sessionSchema.safeParse({ ...raw, id, postures });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid session data");
  try {
    const session = await updateSession(id, parsed.data);
    revalidatePath(`/sessions/${id}`);
    revalidatePath(`/patients/${session.patientId}`);
    return ok(session);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not update session");
  }
}

/** FormData encodes posture rows as `posture[i][field]`. */
function buildPostures(formData: FormData) {
  const map = new Map<string, Record<string, string>>();
  for (const [key, value] of formData.entries()) {
    const m = /^posture\[(\d+)\]\[(\w+)\]$/.exec(key);
    if (!m) continue;
    const [, idx, field] = m;
    const row = map.get(idx) ?? {};
    row[field] = String(value);
    map.set(idx, row);
  }
  return [...map.entries()]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, row]) => row);
}

export async function toggleSessionPaid(
  id: string,
  isPaid: boolean,
): Promise<ActionResult<unknown>> {
  try {
    const session = await setSessionPaid(id, isPaid);
    revalidatePath(`/sessions/${id}`);
    revalidatePath(`/patients/${session.patientId}`);
    return ok(session);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not update payment");
  }
}

export async function getSessionById(id: string) {
  return getSession(id);
}

export async function getPatientSessions(patientId: string) {
  return listSessions(patientId);
}

export async function getPrevSession(patientId: string, sessionNo: number) {
  return getPreviousSession(patientId, sessionNo);
}

export async function getNextSessionNo(patientId: string) {
  return peekNextSessionNo(patientId);
}

export async function getSessionPrintData(id: string) {
  return getPrintData(id);
}
