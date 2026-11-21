"use client";

import { useEffect } from "react";

export function useAutoDismiss(
  msg: { kind: "ok" | "error"; text: string } | null,
  clear: () => void,
  ms = 5000,
) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(clear, ms);
    return () => clearTimeout(t);
  }, [msg, clear, ms]);
}
