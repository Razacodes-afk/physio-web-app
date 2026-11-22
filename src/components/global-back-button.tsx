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
  // /patients/<id>/sessions/new and /patients/<id>/sessions/<sid> -> the patient
  const s = /^\/patients\/([^/]+)\/sessions\/[^/]+$/.exec(pathname);
  if (s) return `/patients/${s[1]}`;
  const parts = pathname.split("/").filter(Boolean);
  parts.pop();
  return parts.length ? `/${parts.join("/")}` : "/dashboard";
}

function labelFor(parent: string): string | null {
  if (LABELS[parent]) return LABELS[parent];
  if (/^\/patients\/[^/]+$/.test(parent)) return "patient";
  if (/^\/patients\/[^/]+\/sessions\/[^/]+$/.test(parent)) return "session";
  return null;
}

export function GlobalBackButton() {
  const pathname = usePathname();
  if (pathname === "/dashboard" || pathname === "/") return null;

  const parent = parentOf(pathname);
  const name = labelFor(parent);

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
