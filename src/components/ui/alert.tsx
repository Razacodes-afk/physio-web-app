"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "error" | "success" | "warning";

type ToastPayload = {
  id: number;
  variant: AlertVariant;
  text: string;
};

let currentToast: ToastPayload | null = null;
let dismissTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

function subscribeToast(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getToastSnapshot() {
  return currentToast;
}

function getServerToastSnapshot() {
  return null;
}

const subscribeHydrated = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

function useHydrated() {
  return React.useSyncExternalStore(
    subscribeHydrated,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
}

export const toast = {
  show(text: string, variant: AlertVariant = "info") {
    if (dismissTimer) clearTimeout(dismissTimer);
    currentToast = { id: Date.now() + Math.random(), variant, text };
    emit();
    dismissTimer = setTimeout(() => {
      currentToast = null;
      dismissTimer = null;
      emit();
    }, 3000);
  },
  success(text: string) {
    this.show(text, "success");
  },
  error(text: string) {
    this.show(text, "error");
  },
  info(text: string) {
    this.show(text, "info");
  },
  warning(text: string) {
    this.show(text, "warning");
  },
};

function FloatingBox({
  variant = "info",
  className,
  children,
}: {
  variant?: AlertVariant;
  className?: string;
  children: React.ReactNode;
}) {
  const styles = {
    info: "border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100",
    error: "border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950 dark:text-red-100",
    success: "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100",
    warning: "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100",
  } as const;

  const accent = {
    info: "bg-blue-600",
    error: "bg-red-600",
    success: "bg-emerald-600",
    warning: "bg-amber-500",
  } as const;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed top-5 right-5 z-50 flex w-auto max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition-all duration-200 print:hidden",
        styles[variant],
        className,
      )}
    >
      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", accent[variant])} />
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function GlobalToaster() {
  const hydrated = useHydrated();
  const current = React.useSyncExternalStore(
    subscribeToast,
    getToastSnapshot,
    getServerToastSnapshot,
  );

  if (!hydrated || !current) return null;

  return createPortal(
    <FloatingBox variant={current.variant}>{current.text}</FloatingBox>,
    document.body,
  );
}

export function Alert({
  className,
  variant = "info",
  children,
}: {
  className?: string;
  variant?: AlertVariant;
  children: React.ReactNode;
}) {
  const hydrated = useHydrated();
  const [hidden, setHidden] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setHidden(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!hydrated || hidden) return null;

  return createPortal(
    <FloatingBox variant={variant} className={className}>
      {children}
    </FloatingBox>,
    document.body,
  );
}