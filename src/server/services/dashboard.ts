import { db } from "@/lib/db";
import { toDateInputValue } from "@/lib/date-input";
import { getSettings } from "./settings";

/**
 * Dashboard numbers (FR-D1).
 * Day and month windows use the computer's local time. Session dates are
 * stored as the date the doctor picked, so this is right for a clinic whose
 * PC clock is in the clinic's own time zone.
 */
export async function getDashboardStats() {
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const inMonth = { gte: monthStart, lt: monthEnd };

  const patientSelect = { select: { id: true, code: true, fullName: true } };

  const [
    totalPatients,
    monthSessions,
    monthPaid,
    unpaid,
    today,
    upcomingToday,
    unpaidList,
  ] = await Promise.all([
    db.patient.count({ where: { deletedAt: null } }),
    db.session.count({ where: { date: inMonth } }),
    db.session.aggregate({
      _sum: { fee: true },
      where: { date: inMonth, isPaid: true },
    }),
    db.session.aggregate({
      _count: { _all: true },
      _sum: { fee: true },
      where: { isPaid: false },
    }),
    db.session.findMany({
      where: { date: { gte: dayStart, lt: dayEnd } },
      orderBy: { sessionNo: "asc" },
      include: { patient: patientSelect },
    }),
    db.session.findMany({
      where: {
        nextVisitDate: { gte: dayStart, lt: dayEnd },
        patient: { deletedAt: null },
      },
      orderBy: [{ sessionNo: "desc" }, { date: "desc" }],
      include: { patient: patientSelect },
    }),
    db.session.findMany({
      where: { isPaid: false },
      orderBy: { date: "desc" },
      take: 8,
      include: { patient: patientSelect },
    }),
  ]);

  return {
    totalPatients,
    monthSessions,
    monthIncome: monthPaid._sum.fee ?? 0,
    unpaidCount: unpaid._count._all,
    unpaidAmount: unpaid._sum.fee ?? 0,
    today,
    upcomingToday,
    unpaidList,
  };
}

/* ------------------------------------------------------------------ */
/* CSV export (FR-D2)                                                  */
/* ------------------------------------------------------------------ */

/** A value Excel must keep as text (for example a phone number's leading 0). */
type TextCell = { text: string };
const asText = (s: string | null | undefined): TextCell | null =>
  s ? { text: s } : null;

const NUMBER_LIKE = /^[+-]?[\d\s().-]+$/;

function cell(v: unknown): string {
  if (v == null) return "";
  let s: string;
  if (typeof v === "object" && v !== null && "text" in v) {
    s = `="${String((v as TextCell).text).replace(/"/g, "")}"`;
  } else {
    s = v instanceof Date ? toDateInputValue(v) : String(v);
    // Stop text that starts with = + - @ from running as an Excel formula.
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s) && !NUMBER_LIKE.test(s)) {
      s = `'${s}`;
    }
  }
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** UTF-8 with a BOM and Windows line breaks, so Excel shows every language correctly. */
function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers, ...rows].map((r) => r.map(cell).join(","));
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

const yesNo = (b: boolean) => (b ? "Yes" : "No");

export async function patientsCsv(): Promise<string> {
  const patients = await db.patient.findMany({
    orderBy: { createdAt: "asc" },
    include: { sessions: { select: { date: true } } },
  });

  const headers = [
    "Patient ID",
    "Full name",
    "Gender",
    "Age",
    "Phone",
    "Medical history",
    "Notes",
    "Sessions",
    "Last visit",
    "Deleted",
    "Added on",
  ];

  const rows = patients.map((p) => {
    const last = p.sessions.length
      ? p.sessions.map((s) => s.date).sort((a, b) => b.getTime() - a.getTime())[0]
      : null;
    return [
      p.code,
      p.fullName,
      p.gender,
      p.age,
      asText(p.phone),
      p.medicalHistory,
      p.notes,
      p.sessions.length,
      last,
      yesNo(p.deletedAt != null),
      p.createdAt,
    ];
  });

  return toCsv(headers, rows);
}

export async function sessionsCsv(): Promise<string> {
  const [settings, sessions] = await Promise.all([
    getSettings(),
    db.session.findMany({
      orderBy: [{ date: "asc" }, { sessionNo: "asc" }],
      include: {
        patient: { select: { code: true, fullName: true } },
        postures: {
          orderBy: { sortOrder: "asc" },
          include: { posture: { select: { title: true } } },
        },
      },
    }),
  ]);

  const headers = [
    "Patient ID",
    "Patient name",
    "Session no",
    "Date",
    "Problem",
    "Pain score",
    "Diagnosis",
    "Assessment",
    "Treatment given",
    "Prescription",
    "Advice",
    "Next visit",
    `Fee (${settings.currency})`,
    "Paid",
    "Exercises",
  ];

  const rows = sessions.map((s) => [
    s.patient.code,
    s.patient.fullName,
    s.sessionNo,
    s.date,
    s.chiefComplaint,
    s.painScore,
    s.diagnosis,
    s.assessment,
    s.treatmentGiven,
    s.prescription,
    s.adviceLine,
    s.nextVisitDate,
    s.fee,
    yesNo(s.isPaid),
    s.postures
      .map((sp) => {
        const title = sp.titleSnap ?? sp.posture?.title ?? "Posture";
        const bits = [
          sp.reps != null ? `${sp.reps} ${sp.repsUnit ?? "times"}` : null,
          sp.sets != null ? `${sp.sets} sets` : null,
          sp.holdSecs ? `${sp.holdSecs}s hold` : null,
          sp.timesPerDay ? `${sp.timesPerDay}x/day` : null,
        ].filter(Boolean);
        return bits.length ? `${title} (${bits.join(", ")})` : title;
      })
      .join(" | "),
  ]);

  return toCsv(headers, rows);
}