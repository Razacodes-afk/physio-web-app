"use client";

import { useRouter } from "next/navigation";
import { TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** A table row that opens `href` when clicked anywhere (unless text is being selected). */
export function ClickableRow({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <TableRow
      onClick={() => {
        if (window.getSelection()?.toString()) return;
        router.push(href);
      }}
      className={cn("cursor-pointer hover:bg-secondary/60", className)}
    >
      {children}
    </TableRow>
  );
}