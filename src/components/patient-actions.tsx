"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { deletePatient, restorePatient } from "@/server/actions/patients";

type Message = { kind: "ok" | "error"; text: string };

export function PatientActions({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  useAutoDismiss(message, () => setMessage(null));

  async function onDelete() {
    setPending(true);
    try {
      const res = await deletePatient(id);
      if (res.ok) {
        router.push("/patients");
        router.refresh();
        return;
      }
      setMessage({ kind: "error", text: res.error });
    } catch {
      setMessage({ kind: "error", text: "Could not delete patient. Please try again." });
    }
    setPending(false);
    setConfirmOpen(false);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span title="Coming in the next update">
          <Button disabled>New session</Button>
        </span>
        <Link href={`/patients/${id}/edit`}>
          <Button variant="outline">Edit</Button>
        </Link>
        <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
          Delete
        </Button>
      </div>
      {message && (
        <Alert variant={message.kind === "ok" ? "success" : "error"} className="mt-3">
          {message.text}
        </Alert>
      )}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogHeader>
          <DialogTitle>Delete patient?</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-muted-foreground">
            {name} will be moved to Deleted. You can restore them for 30 days.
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
    </>
  );
}

export function RestorePatientButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Message | null>(null);
  useAutoDismiss(error, () => setError(null));

  async function onRestore() {
    setPending(true);
    try {
      const res = await restorePatient(id);
      if (res.ok) {
        router.refresh();
        return;
      }
      setError({ kind: "error", text: res.error });
    } catch {
      setError({ kind: "error", text: "Could not restore patient." });
    }
    setPending(false);
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {error && <span className="text-xs text-destructive">{error.text}</span>}
      <Button size="sm" variant="outline" onClick={onRestore} disabled={pending}>
        {pending ? "Restoring…" : "Restore"}
      </Button>
    </div>
  );
}

/** Edit + Delete buttons for one row of the patients table. */
export function PatientRowActions({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  useAutoDismiss(message, () => setMessage(null));

  async function onDelete() {
    setPending(true);
    try {
      const res = await deletePatient(id);
      if (res.ok) {
        setPending(false);
        setConfirmOpen(false);
        router.refresh();
        return;
      }
      setMessage({ kind: "error", text: res.error });
    } catch {
      setMessage({ kind: "error", text: "Could not delete patient." });
    }
    setPending(false);
    setConfirmOpen(false);
  }

  return (
    // stopPropagation: clicks here (and in the dialog) must not open the row's link
    <div
      className="flex items-center justify-end gap-2"
      onClick={(e) => e.stopPropagation()}
    >
      {message && <span className="text-xs text-destructive">{message.text}</span>}
      <Link href={`/patients/${id}/edit`}>
        <Button size="sm" variant="outline">
          Edit
        </Button>
      </Link>
      <Button size="sm" variant="destructive" onClick={() => setConfirmOpen(true)}>
        Delete
      </Button>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogHeader>
          <DialogTitle>Delete patient?</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-muted-foreground">
            {name} will be moved to Deleted. You can restore them for 30 days.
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
