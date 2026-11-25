"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  activatePostureAction,
  deactivatePostureAction,
  deletePostureAction,
} from "@/server/actions/postures";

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

  async function toggleActive() {
    setPending(true);
    try {
      const res = isActive
        ? await deactivatePostureAction(id)
        : await activatePostureAction(id);
      if (res.ok) {
        toast.success(isActive ? `“${title}” deactivated.` : `“${title}” activated.`);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } catch {
      toast.error("Something went wrong.");
    }
    setPending(false);
  }

  async function onDelete() {
    setPending(true);
    try {
      const res = await deletePostureAction(id);
      if (res.ok) {
        toast.success(`“${title}” deleted.`);
        setConfirmOpen(false);
        router.refresh();
      } else {
        toast.error(res.error);
        setConfirmOpen(false);
      }
    } catch {
      toast.error("Could not delete posture.");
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