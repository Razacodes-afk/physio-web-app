"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toggleSessionPaid } from "@/server/actions/sessions";

export function SessionActions({
  patientId,
  sessionId,
  isPaid,
}: {
  patientId: string;
  sessionId: string;
  isPaid: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onToggle() {
    setPending(true);
    try {
      const res = await toggleSessionPaid(sessionId, !isPaid);
      if (res.ok) {
        toast.success(!isPaid ? "Marked as paid." : "Marked as unpaid.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } catch {
      toast.error("Could not update payment.");
    }
    setPending(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/sessions/${sessionId}/print`}>
          <Button>Print sheet</Button>
        </Link>
        <Link href={`/patients/${patientId}/sessions/${sessionId}/edit`}>
          <Button variant="outline">Edit</Button>
        </Link>
        <Button variant="outline" onClick={onToggle} disabled={pending}>
          {isPaid ? "Mark as unpaid" : "Mark as paid"}
        </Button>
      </div>
    </div>
  );
}