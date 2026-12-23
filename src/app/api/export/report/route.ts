import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { reportCsv, type ReportType } from "@/server/services/dashboard";

const VALID_TYPES = new Set<ReportType>([
  "sessions",
  "patient_sessions",
  "patients",
  "patient_profile",
  "income",
  "unpaid",
]);

function parseDateParam(raw: string | null, endOfDay = false): Date | undefined {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return undefined;
  const [y, m, d] = raw.split("-").map(Number);
  return endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const rawType = (sp.get("type") ?? "sessions") as ReportType;
  const type: ReportType = VALID_TYPES.has(rawType) ? rawType : "sessions";

  const patientId = sp.get("patientId")?.trim() || undefined;
  const from = parseDateParam(sp.get("from"), false);
  const to = parseDateParam(sp.get("to"), true);

  try {
    const csv = await reportCsv({ type, patientId, from, to });
    const stamp = new Date().toISOString().slice(0, 10);
    const suffix =
      from || to
        ? `_${sp.get("from") || "start"}_to_${sp.get("to") || stamp}`
        : `_${stamp}`;
    const filename = `clinic_${type}${suffix}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Export failed" },
      { status: 400 },
    );
  }
}