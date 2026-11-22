"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintToolbar({
  backHref,
  autoPrint,
}: {
  backHref: string;
  autoPrint: boolean;
}) {
  const done = useRef(false);

  // "Save & Print": open the print dialog once the page and images are ready.
  useEffect(() => {
    if (!autoPrint || done.current) return;
    done.current = true;
    const t = setTimeout(() => window.print(), 700);
    return () => clearTimeout(t);
  }, [autoPrint]);

  return (
    <div className="ps-toolbar">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium hover:bg-secondary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to session
      </Link>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">
          Paper: A4 · Margins: None · Background graphics: On
        </span>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print / Save as PDF
        </Button>
      </div>
    </div>
  );
}
