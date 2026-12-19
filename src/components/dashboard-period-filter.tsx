"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";

export type DashboardPeriod = "today" | "month" | "year";

export function DashboardPeriodFilter({
  period,
  year,
  years,
}: {
  period: DashboardPeriod;
  year: number;
  years: number[];
}) {
  const router = useRouter();

  function navigate(nextPeriod: DashboardPeriod, nextYear: number) {
    const params = new URLSearchParams();
    params.set("period", nextPeriod);
    if (nextPeriod === "year") {
      params.set("year", String(nextYear));
    }
    router.push(`/dashboard?${params.toString()}`);
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label="Dashboard period"
        value={period}
        onChange={(e) => {
          const next = e.currentTarget.value as DashboardPeriod;
          navigate(next, year);
        }}
        className="w-28 rounded-xl"
      >
        <option value="today">Today</option>
        <option value="month">Month</option>
        <option value="year">Year</option>
      </Select>

      {period === "year" && (
        <Select
          aria-label="Select year"
          value={String(year)}
          onChange={(e) => {
            const nextYear = Number(e.currentTarget.value) || years[0];
            navigate("year", nextYear);
          }}
          className="w-24 rounded-xl"
        >
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}