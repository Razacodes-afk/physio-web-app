"use client";

import { useEffect } from "react";
import { signOut } from "next-auth/react";

/** 15-minute inactivity auto-logout (NFR-S2). */
const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

export function IdleTimer() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const logout = () => {
      void signOut({ callbackUrl: "/login?reason=idle" });
    };

    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(logout, IDLE_TIMEOUT_MS);
    };

    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "keydown",
      "wheel",
      "scroll",
      "touchstart",
    ];
    events.forEach((event) =>
      window.addEventListener(event, reset, { passive: true }),
    );
    reset();

    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, []);

  return null;
}
