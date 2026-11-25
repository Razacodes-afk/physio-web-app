import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { fmtDate } from "@/lib/utils";
import { getDashboardStats } from "@/server/services/dashboard";
import { getSettings } from "@/server/services/settings";

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-2xl font-semibold">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

const linkButton =
  "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-secondary";

export default async function DashboardPage() {
  const [stats, settings] = await Promise.all([getDashboardStats(), getSettings()]);
  const money = (n: number) => `${settings.currency} ${n.toLocaleString("en-US")}`;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <CardTitle>Dashboard</CardTitle>
            <CardDescription>{fmtDate(new Date())}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form action="/patients" method="get" className="flex items-center gap-2">
              <Input
                name="q"
                placeholder="Find a patient…"
                aria-label="Find a patient"
                className="w-48"
              />
              <Button type="submit" variant="outline">
                Search
              </Button>
            </form>
            <Link href="/patients/new">
              <Button>New patient</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard label="Today’s sessions" value={stats.today.length} />
          <StatCard label="Total patients" value={stats.totalPatients} />
          <StatCard label="Sessions this month" value={stats.monthSessions} />
          <StatCard
            label="Income this month"
            value={money(stats.monthIncome)}
            sub="Paid sessions only"
          />
          <StatCard
            label="Unpaid sessions"
            value={stats.unpaidCount}
            sub={stats.unpaidCount > 0 ? `${money(stats.unpaidAmount)} owed` : "All paid"}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Today’s sessions</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.today.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No sessions today.
              </p>
            ) : (
              <ul className="space-y-2">
                {stats.today.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/patients/${s.patient.id}/sessions/${s.id}`}
                      className="flex items-center justify-between gap-3 rounded-md border p-3 hover:bg-secondary/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{s.patient.fullName}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.patient.code} · Session {s.sessionNo}
                        </p>
                      </div>
                      <Badge variant={s.isPaid ? "success" : "secondary"}>
                        {s.isPaid ? "Paid" : "Unpaid"}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unpaid sessions</CardTitle>
            <CardDescription>Most recent first.</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.unpaidList.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nothing is owed.
              </p>
            ) : (
              <>
                <ul className="space-y-2">
                  {stats.unpaidList.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/patients/${s.patient.id}/sessions/${s.id}`}
                        className="flex items-center justify-between gap-3 rounded-md border p-3 hover:bg-secondary/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{s.patient.fullName}</p>
                          <p className="text-xs text-muted-foreground">
                            Session {s.sessionNo} · {fmtDate(s.date)}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-medium">{money(s.fee)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {stats.unpaidCount > stats.unpaidList.length && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    and {stats.unpaidCount - stats.unpaidList.length} more
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Export</CardTitle>
          <CardDescription>
            Download your records as CSV files. They open in Excel.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <a href="/api/export/patients" download className={linkButton}>
            Download patients (CSV)
          </a>
          <a href="/api/export/sessions" download className={linkButton}>
            Download sessions (CSV)
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
