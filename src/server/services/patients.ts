import { db } from "@/lib/db";
import { patientSchema, type PatientInput } from "@/lib/validations/patient";
import { audit, diffRecords } from "./audit";

const CODE_PREFIX = "PT-";

async function nextPatientCode(findMany: typeof db.patient.findMany) {
  const rows = await findMany({ select: { code: true } });
  let max = 0;
  for (const r of rows) {
    const n = parseInt(r.code.replace(CODE_PREFIX, ""), 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `${CODE_PREFIX}${max + 1}`;
}

export async function createPatient(input: PatientInput) {
  const parsed = patientSchema.parse(input);
  const patient = await db.$transaction(async (tx) => {
    const code = await nextPatientCode(tx.patient.findMany);
    const created = await tx.patient.create({
      data: {
        code,
        fullName: parsed.fullName,
        gender: parsed.gender || null,
        dateOfBirth: parsed.dateOfBirth ? new Date(parsed.dateOfBirth) : null,
        age: parsed.age ?? null,
        phone: parsed.phone || null,
        address: parsed.address || null,
        occupation: parsed.occupation || null,
        medicalHistory: parsed.medicalHistory || null,
        notes: parsed.notes || null,
      },
    });
    return created;
  });
  await audit("Patient", patient.id, "CREATE", { code: patient.code, fullName: patient.fullName });
  return patient;
}

export async function listPatients(opts: {
  q?: string;
  page?: number;
  pageSize?: number;
  includeDeleted?: boolean;
  deletedOnly?: boolean;
} = {}) {
  const { q = "", page = 1, pageSize = 20, includeDeleted = false, deletedOnly = false } = opts;
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const where = {
    deletedAt: deletedOnly ? { gte: cutoff } : includeDeleted ? undefined : null,
    OR: q
      ? [
          { fullName: { contains: q } },
          { phone: { contains: q } },
          { code: { contains: q } },
        ]
      : undefined,
  };
  const [rows, total] = await Promise.all([
    db.patient.findMany({
      where,
      orderBy: deletedOnly ? { deletedAt: "desc" as const } : { createdAt: "desc" as const },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        sessions: { select: { date: true } },
        _count: { select: { sessions: true } },
      },
    }),
    db.patient.count({ where }),
  ]);
  return {
    rows: rows.map((p) => ({
      ...p,
      totalSessions: p._count.sessions,
      lastVisit: p.sessions.length
        ? p.sessions.map((s) => s.date).sort((a, b) => b.getTime() - a.getTime())[0]
        : null,
    })),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getPatient(id: string) {
  return db.patient.findUnique({
    where: { id },
    include: {
      sessions: {
        orderBy: { date: "desc" },
        include: { postures: { include: { posture: true } } },
      },
    },
  });
}

export async function updatePatient(id: string, input: PatientInput) {
  const parsed = patientSchema.parse(input);
  const prev = await db.patient.findUnique({ where: { id } });
  if (!prev) throw new Error("Patient not found");
  const next = await db.patient.update({
    where: { id },
    data: {
      fullName: parsed.fullName,
      gender: parsed.gender || null,
      dateOfBirth: parsed.dateOfBirth ? new Date(parsed.dateOfBirth) : null,
      age: parsed.age ?? null,
      phone: parsed.phone || null,
      address: parsed.address || null,
      occupation: parsed.occupation || null,
      medicalHistory: parsed.medicalHistory || null,
      notes: parsed.notes || null,
    },
  });
  await audit("Patient", id, "UPDATE", diffRecords(prev, next));
  return next;
}

/** Soft delete (FR-P6). Records stay recoverable for 30 days. */
export async function softDeletePatient(id: string) {
  const patient = await db.patient.findUnique({ where: { id } });
  if (!patient) throw new Error("Patient not found");
  await db.patient.update({ where: { id }, data: { deletedAt: new Date() } });
  await audit("Patient", id, "DELETE", { soft: true, code: patient.code });
}

export async function restorePatient(id: string) {
  const patient = await db.patient.findUnique({ where: { id } });
  if (!patient) throw new Error("Patient not found");
  await db.patient.update({ where: { id }, data: { deletedAt: null } });
  await audit("Patient", id, "UPDATE", { restored: true });
}

/**
 * Purge patients soft-deleted more than 30 days ago.
 * Only patients with NO sessions are purged: sessions are medical records
 * that must be kept (NFR-L1), and the database blocks deleting them anyway.
 */
export async function purgeOldDeletedPatients() {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const stale = await db.patient.findMany({
    where: { deletedAt: { lt: cutoff }, sessions: { none: {} } },
    select: { id: true, code: true },
  });
  for (const p of stale) {
    await db.patient.delete({ where: { id: p.id } });
    await audit("Patient", p.id, "DELETE", { hard: true, code: p.code });
  }
  return stale.length;
}
