"use client";

import { useRouter } from "next/navigation";
import { TableRow } from "@/components/ui/table";

/** A table row that opens `href` when clicked anywhere (unless text is being selected). */
export function ClickableRow({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <TableRow
      onClick={() => {
        if (window.getSelection()?.toString()) return;
        router.push(href);
      }}
      className="cursor-pointer hover:bg-secondary/60"
    >
      {children}
    </TableRow>
  );
}
