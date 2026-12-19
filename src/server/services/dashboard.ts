import { db } from "@/lib/db";
import { toDateInputValue } from "@/lib/date-input";
import { getSettings } from "./settings";

export type DashboardPeriod = "today" | "month" | "year";

export interface DashboardStatsQuery {
  period?: DashboardPeriod;
  year?: number;
}

/**
 * Dashboard numbers (FR-D1).
 * Day, month, and year windows use the computer's local time. Session dates are
 * stored as the date the doctor picked, so this is right for a clinic whose
 * PC clock is in the clinic's own time zone.
 */
export async function getDashboardStats(query: DashboardStatsQuery = {}) {
  const now = new Date();
  const currentYear = now.getFullYear();

  const period: DashboardPeriod =
    query.period === "month" || query.period === "year" ? query.period : "today";
  const selectedYear =
    typeof query.year === "number" && Number.isFinite(query.year)
      ? Math.min(Math.max(Math.trunc(query.year), 2000), currentYear + 5)
      : currentYear;

  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  let rangeStart: Date;
  let rangeEnd: Date;
  let periodLabel: string;
  let periodTag: string;

  if (period === "month") {
    rangeStart = new Date(now.getFullYear(), now.getMonth(), 1);
    rangeEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    periodLabel = "Current month";
    periodTag = "Month";
  } else if (period === "year") {
    rangeStart = new Date(selectedYear, 0, 1);
    rangeEnd = new Date(selectedYear + 1, 0, 1);
    periodLabel = `Year ${selectedYear}`;
    periodTag = String(selectedYear);
  } else {
    rangeStart = dayStart;
    rangeEnd = dayEnd;
    periodLabel = "Scheduled today";
    periodTag = "Today";
  }

  const inRange = { gte: rangeStart, lt: rangeEnd };
  const patientSelect = { select: { id: true, code: true, fullName: true } };

  const [
    totalPatients,
    periodSessions,
    periodPaid,
    periodUnpaid,
    today,
    upcomingToday,
    unpaidList,
    sessionDates,
  ] = await Promise.all([
    db.patient.count({ where: { deletedAt: null } }),
    db.session.count({ where: { date: inRange } }),
    db.session.aggregate({
      _sum: { fee: true },
      where: { date: inRange, isPaid: true },
    }),
    db.session.aggregate({
      _count: { _all: true },
      _sum: { fee: true },
      where: { date: inRange, isPaid: false },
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
      include: { patient: patientSelect },
    }),
    db.session.findMany({
      select: { date: true },
      orderBy: { date: "desc" },
      take: 500,
    }),
  ]);

  const yearSet = new Set<number>([currentYear, selectedYear]);
  for (const row of sessionDates) {
    yearSet.add(row.date.getFullYear());
  }
  const years = Array.from(yearSet).sort((a, b) => b - a);

  return {
    period,
    selectedYear,
    years,
    periodLabel,
    periodTag,
    totalPatients,
    periodSessions,
    periodIncome: periodPaid._sum.fee ?? 0,
    periodUnpaidCount: periodUnpaid._count._all,
    periodUnpaidAmount: periodUnpaid._sum.fee ?? 0,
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