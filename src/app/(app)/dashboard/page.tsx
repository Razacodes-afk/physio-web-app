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
import { IncomeStatCard } from "@/components/income-card";
import { UnpaidSessionsList } from "@/components/unpaid-sessions-list";
import {
  DashboardPeriodFilter,
  type DashboardPeriod,
} from "@/components/dashboard-period-filter";
import { fmtDate } from "@/lib/utils";
import { getDashboardStats } from "@/server/services/dashboard";
import { getSettings } from "@/server/services/settings";

type CardTone = "teal" | "mint" | "sky" | "violet" | "amber";

const TONE_STYLES: Record<
  CardTone,
  { card: string; badge: string; label: string; value: string }
> = {
  teal: {
    card: "border-[#cfe8e5] bg-[#eef8f7]/80 backdrop-blur-md shadow-none dark:border-teal-800 dark:bg-teal-950/60",
    badge: "bg-[#d6efec] text-[#0f766e] dark:bg-teal-800/60 dark:text-teal-100",
    label: "text-[#1f4e4a] dark:text-teal-200",
    value: "text-[#0f172a] dark:text-white",
  },
  sky: {
    card: "border-[#d8e8f8] bg-[#f2f7fd]/80 backdrop-blur-md shadow-none dark:border-sky-800 dark:bg-sky-950/60",
    badge: "bg-[#dcebfa] text-[#1d4ed8] dark:bg-sky-800/60 dark:text-sky-100",
    label: "text-[#2c4463] dark:text-sky-200",
    value: "text-[#0f172a] dark:text-white",
  },
  violet: {
    card: "border-[#e6def8] bg-[#f6f3fd]/80 backdrop-blur-md shadow-none dark:border-violet-800 dark:bg-violet-950/60",
    badge: "bg-[#e7defd] text-[#5b21b6] dark:bg-violet-800/60 dark:text-violet-100",
    label: "text-[#433863] dark:text-violet-200",
    value: "text-[#0f172a] dark:text-white",
  },
  mint: {
    card: "border-[#d4eedc] bg-[#effaf2]/80 backdrop-blur-md shadow-none dark:border-emerald-800 dark:bg-emerald-950/60",
    badge: "bg-[#d6f2de] text-[#15803d] dark:bg-emerald-800/60 dark:text-emerald-100",
    label: "text-[#244d33] dark:text-emerald-200",
    value: "text-[#0f172a] dark:text-white",
  },
  amber: {
    card: "border-[#f5e5b8] bg-[#fffbeb]/85 backdrop-blur-md shadow-none dark:border-amber-800 dark:bg-amber-950/60",
    badge: "bg-[#fef0c7] text-[#b45309] dark:bg-amber-800/60 dark:text-amber-100",
    label: "text-[#5c4714] dark:text-amber-200",
    value: "text-[#0f172a] dark:text-white",
  },
};

function StatCard({
  label,
  value,
  sub,
  tone,
  tag,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  tone: CardTone;
  tag: string;
}) {
  const s = TONE_STYLES[tone];
  return (
    <div className={`rounded-2xl border p-4 shadow-none ${s.card}`}>
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs font-medium ${s.label}`}>{label}</p>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.badge}`}>
          {tag}
        </span>
      </div>
      <p className={`mt-2 break-words text-2xl font-bold tracking-tight ${s.value}`}>
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

const linkButton =
  "inline-flex items-center justify-center rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2 text-sm font-medium text-teal-900 transition-colors hover:bg-teal-100/80 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-100";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; year?: string }>;
}) {
  const sp = await searchParams;
  const period: DashboardPeriod =
    sp.period === "month" || sp.period === "year" ? sp.period : "today";
  const parsedYear = sp.year ? Number(sp.year) : undefined;

  const [stats, settings] = await Promise.all([
    getDashboardStats({ period, year: parsedYear }),
    getSettings(),
  ]);
  const money = (n: number) => `${settings.currency} ${n.toLocaleString("en-US")}`;

  const sessionsLabel =
    period === "today"
      ? "Today’s sessions"
      : period === "month"
        ? "Sessions this month"
        : `Sessions (${stats.selectedYear})`;

  const incomeLabel =
    period === "today"
      ? "Income today"
      : period === "month"
        ? "Income this month"
        : `Income (${stats.selectedYear})`;

  const unpaidLabel =
    period === "today"
      ? "Unpaid today"
      : period === "month"
        ? "Unpaid this month"
        : `Unpaid (${stats.selectedYear})`;

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl shadow-none">
        <CardHeader className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <CardTitle className="text-xl">Dashboard</CardTitle>
            <CardDescription>{fmtDate(new Date())}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form action="/patients" method="get" className="flex items-center gap-2">
              <Input
                name="q"
                placeholder="Find a patient…"
                aria-label="Find a patient"
                className="w-48 rounded-xl"
              />
              <Button type="submit" variant="outline" className="rounded-xl">
                Search
              </Button>
            </form>
            <DashboardPeriodFilter
              period={stats.period}
              year={stats.selectedYear}
              years={stats.years}
            />
            <Link href="/patients/new">
              <Button className="rounded-xl">New patient</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total patients"
            value={stats.totalPatients}
            sub="Active records"
            tone="sky"
            tag="Clinic"
          />
          <StatCard
            label={sessionsLabel}
            value={stats.periodSessions}
            sub={stats.periodLabel}
            tone="violet"
            tag={stats.periodTag}
          />
          <IncomeStatCard
            label={incomeLabel}
            amount={stats.periodIncome}
            currency={settings.currency}
            sub="Paid sessions only"
            tag={stats.periodTag}
          />
          <StatCard
            label={unpaidLabel}
            value={stats.periodUnpaidCount}
            sub={
              stats.periodUnpaidCount > 0
                ? `${money(stats.periodUnpaidAmount)} owed`
                : "All paid"
            }
            tone="amber"
            tag={stats.periodUnpaidCount > 0 ? stats.periodTag : "Clear"}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl shadow-none">
          <CardHeader>
            <CardTitle>Today’s coming sessions</CardTitle>
            <CardDescription>Patients with next visit set for today.</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.upcomingToday.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No coming sessions scheduled for today.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {stats.upcomingToday.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/patients/${s.patient.id}/sessions/new`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-teal-100 bg-[#eef8f7]/75 p-3 backdrop-blur-xs transition-colors hover:bg-[#e2f3f1] dark:border-teal-900/50 dark:bg-teal-950/20"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{s.patient.fullName}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.patient.code} · From Session {s.sessionNo} ({fmtDate(s.date)})
                        </p>
                      </div>
                      <Badge variant="outline" className="shrink-0 bg-white/80 dark:bg-black/20">
                        Coming today
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-none">
          <CardHeader>
            <CardTitle>Unpaid sessions</CardTitle>
            <CardDescription>Most recent first.</CardDescription>
          </CardHeader>
          <CardContent>
            <UnpaidSessionsList
              items={stats.unpaidList.map((s) => ({
                id: s.id,
                patientId: s.patient.id,
                patientName: s.patient.fullName,
                sessionNo: s.sessionNo,
                dateLabel: fmtDate(s.date),
                feeLabel: money(s.fee),
              }))}
            />
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl shadow-none">
        <CardHeader>
          <CardTitle>Export</CardTitle>
          <CardDescription>
            Download your records as CSV files. They open in Excel.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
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