import { db } from "@/lib/db";
import type { Posture } from "@prisma/client";
import { audit, diffRecords } from "./audit";
import { getSettings } from "./settings";
import {
  sessionSchema,
  type SessionInput,
  type SessionPostureInput,
} from "@/lib/validations/session";

type Tx = typeof db;

async function nextSessionNo(
  patientId: string,
  findMany: Tx["session"]["findMany"],
) {
  const last = await findMany({
    where: { patientId },
    orderBy: { sessionNo: "desc" },
    take: 1,
    select: { sessionNo: true },
  });
  return (last[0]?.sessionNo ?? 0) + 1;
}

/**
 * Build SessionPosture rows from the validated input, freezing the
 * print-relevant posture fields into snapshot columns (FR-S7: editing or
 * deleting a posture later must not rewrite a past session's print sheet).
 */
async function toPostureRows(
  postures: SessionPostureInput[],
  posture: Tx["posture"],
) {
  const ids = [...new Set(postures.map((p) => p.postureId))];
  const found = await posture.findMany({ where: { id: { in: ids } } });
  const byId = new Map<string, Posture>(found.map((p) => [p.id, p]));
  return postures.map((p) => {
    const src = byId.get(p.postureId);
    return {
      postureId: p.postureId,
      reps: p.reps ?? null,
      repsUnit: p.repsUnit ?? null,
      sets: p.sets ?? null,
      holdSecs: p.holdSecs ?? null,
      timesPerDay: p.timesPerDay ?? null,
      frequency: p.frequency ?? null,
      note: p.note ?? null,
      sortOrder: p.sortOrder,
      titleSnap: src?.title ?? null,
      shortInstructionSnap: src?.shortInstruction ?? null,
      imagePathSnap: src?.imagePath ?? null,
    };
  });
}

/** Create a session. sessionNo is computed inside a transaction (FR-S1) and
 *  the fee is snapshotted from Settings at creation (FR-S4/FR-S5). */
export async function createSession(input: SessionInput) {
  const parsed = sessionSchema.parse(input);
  const session = await db.$transaction(async (tx) => {
    const sessionNo = await nextSessionNo(parsed.patientId, tx.session.findMany);
    const created = await tx.session.create({
      data: {
        patientId: parsed.patientId,
        sessionNo,
        date: new Date(parsed.date),
        chiefComplaint: parsed.chiefComplaint || null,
        painScore: parsed.painScore ?? null,
        assessment: parsed.assessment || null,
        diagnosis: parsed.diagnosis || null,
        treatmentGiven: parsed.treatmentGiven || null,
        prescription: parsed.prescription || null,
        adviceLine: parsed.adviceLine || null,
        nextVisitDate: parsed.nextVisitDate ? new Date(parsed.nextVisitDate) : null,
        fee: parsed.fee,
        isPaid: parsed.isPaid ?? false,
        postures: {
          create: await toPostureRows(parsed.postures, tx.posture),
        },
      },
      include: { postures: { include: { posture: true } } },
    });
    return created;
  });
  await audit("Session", session.id, "CREATE", {
    patientId: session.patientId,
    sessionNo: session.sessionNo,
    fee: session.fee,
  });
  return session;
}

/** Edit a past session (FR-S7); every change is audited. */
export async function updateSession(id: string, input: SessionInput) {
  const parsed = sessionSchema.parse(input);
  const prev = await db.session.findUnique({ where: { id } });
  if (!prev) throw new Error("Session not found");

  const next = await db.$transaction(async (tx) => {
    const updated = await tx.session.update({
      where: { id },
      data: {
        date: new Date(parsed.date),
        chiefComplaint: parsed.chiefComplaint || null,
        painScore: parsed.painScore ?? null,
        assessment: parsed.assessment || null,
        diagnosis: parsed.diagnosis || null,
        treatmentGiven: parsed.treatmentGiven || null,
        prescription: parsed.prescription || null,
        adviceLine: parsed.adviceLine || null,
        nextVisitDate: parsed.nextVisitDate ? new Date(parsed.nextVisitDate) : null,
        fee: parsed.fee,
        isPaid: parsed.isPaid ?? prev.isPaid,
      },
    });

    await tx.sessionPosture.deleteMany({ where: { sessionId: id } });
    const rows = await toPostureRows(parsed.postures, tx.posture);
    await tx.sessionPosture.createMany({
      data: rows.map((r) => ({ ...r, sessionId: id })),
    });

    return updated;
  });

  await audit("Session", id, "UPDATE", diffRecords(prev, next));
  return next;
}

export async function getSession(id: string) {
  return db.session.findUnique({
    where: { id },
    include: {
      patient: true,
      postures: {
        include: { posture: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
}

/** Mark a session paid/unpaid without touching other fields (FR-S4). */
export async function setSessionPaid(id: string, isPaid: boolean) {
  const prev = await db.session.findUnique({ where: { id } });
  if (!prev) throw new Error("Session not found");
  const next = await db.session.update({ where: { id }, data: { isPaid } });
  await audit("Session", id, "UPDATE", diffRecords(prev, next));
  return next;
}

export async function listSessions(patientId: string) {
  return db.session.findMany({
    where: { patientId },
    orderBy: { date: "desc" },
    include: { postures: { include: { posture: true } } },
  });
}

/**
 * FR-S6: when starting session N, return session N-1's prescription and
 * postures so the doctor can continue or copy them.
 */
export async function getPreviousSession(patientId: string, sessionNo: number) {
  if (sessionNo <= 1) return null;
  return db.session.findFirst({
    where: { patientId, sessionNo: sessionNo - 1 },
    include: { postures: { include: { posture: true } } },
    orderBy: { date: "desc" },
  });
}

export async function peekNextSessionNo(patientId: string) {
  const last = await db.session.findMany({
    where: { patientId },
    orderBy: { sessionNo: "desc" },
    take: 1,
    select: { sessionNo: true },
  });
  return (last[0]?.sessionNo ?? 0) + 1;
}

/** Everything the print sheet needs in one read (FR-PR9). */
export async function getPrintData(sessionId: string) {
  const session = await db.session.findUnique({
    where: { id: sessionId },
    include: {
      patient: true,
      postures: {
        include: { posture: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  if (!session) return null;
  const settings = await getSettings();
  return { session, patient: session.patient, settings };
}
