"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import {
  activatePostureAction,
  deactivatePostureAction,
  deletePostureAction,
} from "@/server/actions/postures";

type Message = { kind: "ok" | "error"; text: string };

export function PostureCardActions({
  id,
  title,
  isActive,
}: {
  id: string;
  title: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  useAutoDismiss(message, () => setMessage(null));

  async function toggleActive() {
    setPending(true);
    try {
      const res = isActive
        ? await deactivatePostureAction(id)
        : await activatePostureAction(id);
      if (res.ok) {
        router.refresh();
      } else {
        setMessage({ kind: "error", text: res.error });
      }
    } catch {
      setMessage({ kind: "error", text: "Something went wrong." });
    }
    setPending(false);
  }

  async function onDelete() {
    setPending(true);
    try {
      const res = await deletePostureAction(id);
      if (res.ok) {
        setConfirmOpen(false);
        router.refresh();
      } else {
        setMessage({ kind: "error", text: res.error });
        setConfirmOpen(false);
      }
    } catch {
      setMessage({ kind: "error", text: "Could not delete posture." });
      setConfirmOpen(false);
    }
    setPending(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/postures/${id}/edit`}>
          <Button size="sm" variant="outline">
            Edit
          </Button>
        </Link>
        <Button size="sm" variant="outline" onClick={toggleActive} disabled={pending}>
          {isActive ? "Deactivate" : "Activate"}
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => setConfirmOpen(true)}
          disabled={pending}
        >
          Delete
        </Button>
      </div>
      {message && <p className="mt-2 text-xs text-destructive">{message.text}</p>}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogHeader>
          <DialogTitle>Delete posture?</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-muted-foreground">
            “{title}” will be deleted. If it was used in any session, it is
            deactivated instead, so old sessions stay complete.
          </p>
        </DialogContent>
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onDelete} disabled={pending}>
            {pending ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
