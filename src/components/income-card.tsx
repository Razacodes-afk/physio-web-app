"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function IncomeStatCard({
  label,
  amount,
  currency,
  sub,
  tag,
}: {
  label: string;
  amount: number;
  currency: string;
  sub?: string;
  tag: string;
}) {
  const [hidden, setHidden] = useState(false);
  const formatted = `${currency} ${amount.toLocaleString("en-US")}`;

  return (
    <div className="rounded-2xl border border-[#d4eedc] bg-[#effaf2]/80 p-4 shadow-none backdrop-blur-md dark:border-emerald-800 dark:bg-emerald-950/60">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#244d33] dark:text-emerald-200">
          {label}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHidden((prev) => !prev)}
            aria-label={hidden ? "Show income this month" : "Hide income this month"}
            title={hidden ? "Show amount" : "Hide amount"}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#15803d] transition-colors hover:bg-[#d6f2de] dark:text-emerald-200 dark:hover:bg-emerald-900/60"
          >
            {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
          <span className="rounded-full bg-[#d6f2de] px-2 py-0.5 text-[10px] font-semibold text-[#15803d] dark:bg-emerald-800/60 dark:text-emerald-100">
            {tag}
          </span>
        </div>
      </div>
      <p className="mt-2 break-words text-2xl font-bold tracking-tight text-[#0f172a] dark:text-white">
        {hidden ? `${currency} •••••` : formatted}
      </p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}