import * as React from "react";
import { cn } from "@/lib/utils";

export function Alert({
  className,
  variant = "info",
  children,
}: {
  className?: string;
  variant?: "info" | "error" | "success" | "warning";
  children: React.ReactNode;
}) {
  const styles = {
    info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100",
    error: "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
    warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100",
  } as const;
  return (
    <div className={cn("rounded-md border p-3 text-sm", styles[variant], className)}>
      {children}
    </div>
  );
}
