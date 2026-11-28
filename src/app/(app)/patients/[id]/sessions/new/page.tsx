import { notFound } from "next/navigation";
import { SessionForm, type SessionRow } from "@/components/session-form";
import { numToStr, toDateInputValue } from "@/lib/date-input";
import { getNextSessionNo } from "@/server/actions/sessions";
import { getPatientById } from "@/server/actions/patients";
import { getPostures } from "@/server/actions/postures";
import { getSettings } from "@/server/services/settings";

export default async function NewSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await getPatientById(id);
  if (!patient || patient.deletedAt) notFound();

  const [sessionNo, library, settings] = await Promise.all([
    getNextSessionNo(id),
    getPostures({}),
    getSettings(),
  ]);

  // patient.sessions is newest first; copy the postures of the latest one.
  const last = patient.sessions[0];
  const lastRows: SessionRow[] = last
    ? [...last.postures]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((sp) => ({
          postureId: sp.postureId,
          title: sp.titleSnap ?? sp.posture.title,
          imagePath: sp.imagePathSnap ?? sp.posture.imagePath,
          reps: numToStr(sp.reps),
          repsUnit: sp.repsUnit ?? "",
          sets: numToStr(sp.sets),
          holdSecs: numToStr(sp.holdSecs),
          timesPerDay: numToStr(sp.timesPerDay),
          note: sp.note ?? "",
        }))
    : [];

  return (
    <SessionForm
      patient={{ id: patient.id, fullName: patient.fullName, code: patient.code }}
      sessionNo={sessionNo}
      defaultFee={settings.sessionPrice}
      currency={settings.currency}
      discountType={settings.discountType === "percentage" ? "percentage" : "cash"}
      today={toDateInputValue(new Date())}
      library={library.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        imagePath: p.imagePath,
        shortInstruction: p.shortInstruction,
        defaultReps: p.defaultReps,
        defaultSets: p.defaultSets,
        defaultHoldSecs: p.defaultHoldSecs,
      }))}
      lastRows={lastRows}
    />
  );
}