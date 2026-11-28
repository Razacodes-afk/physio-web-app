"use client";

import { useState } from "react";
import Link from "next/link";

export interface UnpaidSessionItem {
  id: string;
  patientId: string;
  patientName: string;
  sessionNo: number;
  dateLabel: string;
  feeLabel: string;
}

export function UnpaidSessionsList({
  items,
  initialCount = 6,
}: {
  items: UnpaidSessionItem[];
  initialCount?: number;
}) {
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nothing is owed.
      </p>
    );
  }

  const hasMore = items.length > initialCount;
  const visible = expanded ? items : items.slice(0, initialCount);

  return (
    <>
      <ul className="space-y-2.5">
        {visible.map((s) => (
          <li key={s.id}>
            <Link
              href={`/patients/${s.patientId}/sessions/${s.id}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/70 bg-[#fffbeb]/80 p-3 backdrop-blur-xs transition-colors hover:bg-[#fef3c7]/80 dark:border-amber-900/50 dark:bg-amber-950/20"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{s.patientName}</p>
                <p className="text-xs text-muted-foreground">
                  Session {s.sessionNo} · {s.dateLabel}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-[#fef0c7] px-2.5 py-1 text-xs font-semibold text-[#b45309] dark:bg-amber-900/40 dark:text-amber-100">
                {s.feeLabel}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-3 inline-flex items-center text-xs font-medium text-amber-800 hover:underline dark:text-amber-200"
        >
          {expanded ? "Less" : "More"}
        </button>
      )}
    </>
  );
}