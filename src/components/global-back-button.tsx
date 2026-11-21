"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

const LABELS: Record<string, string> = {
  "/dashboard": "dashboard",
  "/patients": "patients",
  "/postures": "postures",
  "/settings": "settings",
};

/**
 * One level up: /patients/abc/edit -> /patients/abc -> /patients -> /dashboard.
 * Add a rule here for any route whose parent is not a real page.
 */
function parentOf(pathname: string): string {
  if (/^\/postures\/[^/]+\/edit$/.test(pathname)) return "/postures";
  const parts = pathname.split("/").filter(Boolean);
  parts.pop();
  return parts.length ? `/${parts.join("/")}` : "/dashboard";
}

export function GlobalBackButton() {
  const pathname = usePathname();
  if (pathname === "/dashboard" || pathname === "/") return null;

  const parent = parentOf(pathname);
  const name =
    LABELS[parent] ?? (/^\/patients\/[^/]+$/.test(parent) ? "patient" : null);

  return (
    <div className="mb-4">
      <Link
        href={parent}
        className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium hover:bg-secondary"
      >
        <ArrowLeft className="h-4 w-4" />
        {name ? `Back to ${name}` : "Back"}
      </Link>
    </div>
  );
}
