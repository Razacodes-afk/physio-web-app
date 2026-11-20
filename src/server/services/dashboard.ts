import { format } from "date-fns";
import { db } from "@/lib/db";

function csvEscape(v: unknown): string {
  const s = v == null ? "" : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(rows: Record<string, unknown>[], columns: [string, string][]): string {
  const header = columns.map(([, h]) => csvEscape(h)).join(",");
  const lines = rows.map((r) =>
    columns.map(([k]) => csvEscape(r[k])).join(","),
  );
  return [header, ...lines].join("\r\n");
}

export interface DashboardStats {
  todaySessions: number;
  totalPatients: number;
  monthSessions: number;
  monthIncome: number;
  unpaidSessions: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [todaySessions, totalPatients, monthSessions, income, unpaid] =
    await Promise.all([
      db.session.count({
        where: { date: { gte: todayStart, lt: todayEnd } },
      }),
      db.patient.count({ where: { deletedAt: null } }),
      db.session.count({
        where: { date: { gte: monthStart, lt: monthEnd } },
      }),
      db.session.aggregate({
        where: { date: { gte: monthStart, lt: monthEnd } },
        _sum: { fee: true },
      }),
      db.session.count({ where: { isPaid: false } }),
    ]);

  return {
    todaySessions,
    totalPatients,
    monthSessions,
    monthIncome: income._sum.fee ?? 0,
    unpaidSessions: unpaid,
  };
}

export async function getTodaySessions() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return db.session.findMany({
    where: { date: { gte: start, lt: end } },
    include: { patient: true },
    orderBy: { date: "desc" },
  });
}

export async function exportPatientsCsv(): Promise<string> {
  const patients = await db.patient.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: { sessions: true },
  });
  return toCsv(
    patients.map((p) => ({
      code: p.code,
      name: p.fullName,
      gender: p.gender ?? "",
      age: p.age ?? "",
      dob: p.dateOfBirth ? format(p.dateOfBirth, "yyyy-MM-dd") : "",
      phone: p.phone ?? "",
      address: p.address ?? "",
      occupation: p.occupation ?? "",
      sessions: p.sessions.length,
      createdAt: format(p.createdAt, "yyyy-MM-dd HH:mm"),
    })),
    [
      ["code", "Patient ID"],
      ["name", "Name"],
      ["gender", "Gender"],
      ["age", "Age"],
      ["dob", "Date of Birth"],
      ["phone", "Phone"],
      ["address", "Address"],
      ["occupation", "Occupation"],
      ["sessions", "Total Sessions"],
      ["createdAt", "Created At"],
    ],
  );
}

export async function exportSessionsCsv(): Promise<string> {
  const sessions = await db.session.findMany({
    orderBy: { date: "desc" },
    include: { patient: true, postures: { include: { posture: true } } },
  });
  return toCsv(
    sessions.map((s) => ({
      code: s.patient.code,
      name: s.patient.fullName,
      sessionNo: s.sessionNo,
      date: format(s.date, "yyyy-MM-dd HH:mm"),
      complaint: s.chiefComplaint ?? "",
      painScore: s.painScore ?? "",
      diagnosis: s.diagnosis ?? "",
      fee: s.fee,
      isPaid: s.isPaid ? "Paid" : "Unpaid",
      nextVisit: s.nextVisitDate
        ? format(s.nextVisitDate, "yyyy-MM-dd")
        : "",
      postures: s.postures.map((sp) => sp.posture.title).join("; "),
    })),
    [
      ["code", "Patient ID"],
      ["name", "Name"],
      ["sessionNo", "Session #"],
      ["date", "Date"],
      ["complaint", "Chief Complaint"],
      ["painScore", "Pain Score"],
      ["diagnosis", "Diagnosis"],
      ["fee", "Fee"],
      ["isPaid", "Paid"],
      ["nextVisit", "Next Visit"],
      ["postures", "Postures"],
    ],
  );
}
