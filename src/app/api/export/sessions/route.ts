import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { toDateInputValue } from "@/lib/date-input";
import { sessionsCsv } from "@/server/services/dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

  const csv = await sessionsCsv();
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sessions-${toDateInputValue(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
