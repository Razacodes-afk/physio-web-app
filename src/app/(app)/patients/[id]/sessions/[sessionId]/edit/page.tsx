import { notFound } from "next/navigation";
import { SessionForm, type SessionRow } from "@/components/session-form";
import { numToStr, toDateInputValue } from "@/lib/date-input";
import { getSessionById } from "@/server/actions/sessions";
import { getPatientById } from "@/server/actions/patients";
import { getPostures } from "@/server/actions/postures";
import { getSettings } from "@/server/services/settings";

export default async function EditSessionPage({
  params,
}: {
  params: Promise<{ id: string; sessionId: string }>;
}) {
  const { id, sessionId } = await params;
  const [session, patient, allPostures, settings] = await Promise.all([
    getSessionById(sessionId),
    getPatientById(id),
    getPostures({ includeInactive: true }),
    getSettings(),
  ]);
  if (!session || !patient || session.patientId !== id) notFound();

  const byId = new Map(allPostures.map((p) => [p.id, p]));
  const rows: SessionRow[] = [...session.postures]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((sp) => {
      const lib = byId.get(sp.postureId);
      return {
        postureId: sp.postureId,
        title: sp.titleSnap ?? lib?.title ?? "Posture",
        imagePath: sp.imagePathSnap ?? lib?.imagePath ?? "",
        reps: numToStr(sp.reps),
        repsUnit: sp.repsUnit ?? "",
        sets: numToStr(sp.sets),
        holdSecs: numToStr(sp.holdSecs),
        timesPerDay: numToStr(sp.timesPerDay),
        note: sp.note ?? "",
      };
    });

  return (
    <SessionForm
      patient={{ id: patient.id, fullName: patient.fullName, code: patient.code }}
      sessionNo={session.sessionNo}
      defaultFee={settings.sessionPrice}
      currency={settings.currency}
      discountType={settings.discountType === "percentage" ? "percentage" : "cash"}
      today={toDateInputValue(new Date())}
      library={allPostures
        .filter((p) => p.isActive)
        .map((p) => ({
          id: p.id,
          title: p.title,
          category: p.category,
          imagePath: p.imagePath,
          shortInstruction: p.shortInstruction,
          defaultReps: p.defaultReps,
          defaultSets: p.defaultSets,
          defaultHoldSecs: p.defaultHoldSecs,
        }))}
      lastRows={[]}
      session={{
        id: session.id,
        date: toDateInputValue(session.date),
        chiefComplaint: session.chiefComplaint ?? "",
        painScore: numToStr(session.painScore),
        prescription: session.prescription ?? "",
        adviceLine: session.adviceLine ?? "",
        nextVisitDate: toDateInputValue(session.nextVisitDate),
        fee: String(session.fee),
        discount: String(session.discount ?? 0),
        isPaid: session.isPaid,
        rows,
      }}
    />
  );
}