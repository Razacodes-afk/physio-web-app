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
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s) && !NUMBER_LIKE.test(s)) {
      s = `'${s}`;
    }
  }
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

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

/* ------------------------------------------------------------------ */
/* Flexible CSV Report Builder                                         */
/* ------------------------------------------------------------------ */

export type ReportType =
  | "sessions"
  | "patient_sessions"
  | "patients"
  | "patient_profile"
  | "income"
  | "unpaid";

export interface ReportQuery {
  type: ReportType;
  patientId?: string;
  from?: Date;
  to?: Date;
}

export async function listPatientsForExport() {
  return db.patient.findMany({
    where: { deletedAt: null },
    orderBy: [{ fullName: "asc" }],
    select: { id: true, code: true, fullName: true },
  });
}

function buildDateFilter(from?: Date, to?: Date) {
  if (!from && !to) return undefined;
  const filter: { gte?: Date; lte?: Date } = {};
  if (from) filter.gte = from;
  if (to) filter.lte = to;
  return filter;
}

export async function reportCsv(query: ReportQuery): Promise<string> {
  const settings = await getSettings();
  const dateFilter = buildDateFilter(query.from, query.to);

  if (query.type === "patients") {
    const patients = await db.patient.findMany({
      where: {
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: { sessions: { select: { date: true, fee: true, isPaid: true } } },
    });

    const headers = [
      "Patient ID",
      "Full name",
      "Gender",
      "Age",
      "Phone",
      "Address",
      "Occupation",
      "Medical history",
      "Sessions",
      `Total billed (${settings.currency})`,
      `Total paid (${settings.currency})`,
      "Last visit",
      "Deleted",
      "Added on",
    ];

    const rows = patients.map((p) => {
      const last = p.sessions.length
        ? p.sessions.map((s) => s.date).sort((a, b) => b.getTime() - a.getTime())[0]
        : null;
      const billed = p.sessions.reduce((sum, s) => sum + s.fee, 0);
      const paid = p.sessions.filter((s) => s.isPaid).reduce((sum, s) => sum + s.fee, 0);
      return [
        p.code,
        p.fullName,
        p.gender,
        p.age,
        asText(p.phone),
        p.address,
        p.occupation,
        p.medicalHistory,
        p.sessions.length,
        billed,
        paid,
        last,
        yesNo(p.deletedAt != null),
        p.createdAt,
      ];
    });
    return toCsv(headers, rows);
  }

  if (query.type === "patient_profile") {
    if (!query.patientId) {
      throw new Error("Select a patient for this report.");
    }
    const p = await db.patient.findUnique({
      where: { id: query.patientId },
      include: { sessions: { select: { id: true, fee: true, isPaid: true, date: true } } },
    });
    if (!p) throw new Error("Patient not found.");

    const headers = [
      "Patient ID",
      "Full name",
      "Gender",
      "Age",
      "Phone",
      "Address",
      "Occupation",
      "Medical history",
      "Notes",
      "Sessions count",
      `Total billed (${settings.currency})`,
      `Total paid (${settings.currency})`,
      `Total unpaid (${settings.currency})`,
      "Added on",
    ];
    const billed = p.sessions.reduce((sum, s) => sum + s.fee, 0);
    const paid = p.sessions.filter((s) => s.isPaid).reduce((sum, s) => sum + s.fee, 0);
    const unpaid = billed - paid;

    return toCsv(headers, [
      [
        p.code,
        p.fullName,
        p.gender,
        p.age,
        asText(p.phone),
        p.address,
        p.occupation,
        p.medicalHistory,
        p.notes,
        p.sessions.length,
        billed,
        paid,
        unpaid,
        p.createdAt,
      ],
    ]);
  }

  const where: {
    date?: { gte?: Date; lte?: Date };
    patientId?: string;
    isPaid?: boolean;
  } = {};

  if (dateFilter) where.date = dateFilter;
  if (query.type === "patient_sessions") {
    if (!query.patientId) throw new Error("Select a patient for this report.");
    where.patientId = query.patientId;
  }
  if (query.type === "income") where.isPaid = true;
  if (query.type === "unpaid") where.isPaid = false;

  const sessions = await db.session.findMany({
    where,
    orderBy: [{ date: "desc" }, { sessionNo: "desc" }],
    include: {
      patient: { select: { code: true, fullName: true, phone: true } },
      postures: {
        orderBy: { sortOrder: "asc" },
        include: { posture: { select: { title: true } } },
      },
    },
  });

  const headers = [
    "Patient ID",
    "Patient name",
    "Phone",
    "Session no",
    "Date",
    "Problem",
    "Pain score",
    "Diagnosis",
    "Treatment given",
    "Next visit",
    `Discount (${settings.currency})`,
    `Fee (${settings.currency})`,
    "Status",
    "Exercises",
  ];

  const rows = sessions.map((s) => [
    s.patient.code,
    s.patient.fullName,
    asText(s.patient.phone),
    s.sessionNo,
    s.date,
    s.chiefComplaint,
    s.painScore,
    s.diagnosis,
    s.treatmentGiven,
    s.nextVisitDate,
    s.discount,
    s.fee,
    s.isPaid ? "Paid" : "Unpaid",
    s.postures
      .map((sp) => sp.titleSnap ?? sp.posture?.title ?? "Posture")
      .join(" | "),
  ]);

  return toCsv(headers, rows);
}