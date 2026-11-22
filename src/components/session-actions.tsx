"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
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
  const [error, setError] = useState<string | null>(null);

  async function onToggle() {
    setPending(true);
    setError(null);
    try {
      const res = await toggleSessionPaid(sessionId, !isPaid);
      if (res.ok) router.refresh();
      else setError(res.error);
    } catch {
      setError("Could not update payment.");
    }
    setPending(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span title="Coming in the next update">
          <Button disabled>Print sheet</Button>
        </span>
        <Link href={`/patients/${patientId}/sessions/${sessionId}/edit`}>
          <Button variant="outline">Edit</Button>
        </Link>
        <Button variant="outline" onClick={onToggle} disabled={pending}>
          {isPaid ? "Mark as unpaid" : "Mark as paid"}
        </Button>
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
