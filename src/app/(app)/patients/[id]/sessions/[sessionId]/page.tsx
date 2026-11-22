import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SessionActions } from "@/components/session-actions";
import { fmtDate } from "@/lib/utils";
import { getSessionById } from "@/server/actions/sessions";
import { getPatientById } from "@/server/actions/patients";
import { getPostures } from "@/server/actions/postures";
import { getSettings } from "@/server/services/settings";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="whitespace-pre-wrap break-words text-sm font-medium">
        {value || "—"}
      </p>
    </div>
  );
}

export default async function SessionPage({
  params,
}: {
  params: Promise<{ id: string; sessionId: string }>;
}) {
  const { id, sessionId } = await params;
  const [session, patient, library, settings] = await Promise.all([
    getSessionById(sessionId),
    getPatientById(id),
    getPostures({ includeInactive: true }),
    getSettings(),
  ]);
  if (!session || !patient || session.patientId !== id) notFound();

  const byId = new Map(library.map((p) => [p.id, p]));
  const rows = [...session.postures].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
          <div className="min-w-0">
            <CardTitle>
              Session {session.sessionNo} · {fmtDate(session.date)}
            </CardTitle>
            <CardDescription>
              <Link href={`/patients/${patient.id}`} className="text-primary hover:underline">
                {patient.fullName}
              </Link>{" "}
              ({patient.code})
            </CardDescription>
          </div>
          <SessionActions
            patientId={patient.id}
            sessionId={session.id}
            isPaid={session.isPaid}
          />
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Problem" value={session.chiefComplaint} />
          <Field
            label="Pain score"
            value={session.painScore != null ? `${session.painScore}/10` : null}
          />
          <Field label="Diagnosis" value={session.diagnosis} />
          <Field
            label="Fee"
            value={
              <span className="flex items-center gap-2">
                {settings.currency} {session.fee.toLocaleString()}
                <Badge variant={session.isPaid ? "success" : "secondary"}>
                  {session.isPaid ? "Paid" : "Unpaid"}
                </Badge>
              </span>
            }
          />
          <Field
            label="Next visit"
            value={session.nextVisitDate ? fmtDate(session.nextVisitDate) : null}
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Advice line" value={session.adviceLine} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Assessment" value={session.assessment} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Treatment given" value={session.treatmentGiven} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Prescription" value={session.prescription} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Home exercises</CardTitle>
          <CardDescription>
            {rows.length} posture{rows.length !== 1 ? "s" : ""} on the patient’s sheet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {rows.map((sp, i) => {
              const lib = byId.get(sp.postureId);
              const title = sp.titleSnap ?? lib?.title ?? "Posture";
              const image = sp.imagePathSnap ?? lib?.imagePath ?? "";
              const parts = [
                sp.reps != null ? `${sp.reps} ${sp.repsUnit ?? "times"}` : null,
                sp.sets != null ? `${sp.sets} set${sp.sets === 1 ? "" : "s"}` : null,
                sp.holdSecs != null ? `${sp.holdSecs}s hold` : null,
                sp.timesPerDay != null ? `${sp.timesPerDay}× a day` : null,
              ].filter(Boolean);
              return (
                <li key={sp.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  {image && (
                    // eslint-disable-next-line @next/next/no-img-element -- local uploads
                    <img
                      src={image}
                      alt=""
                      className="h-14 w-14 shrink-0 rounded-md border object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium">{title}</p>
                    <p className="text-sm text-muted-foreground">{parts.join(" · ") || "—"}</p>
                    {sp.note && <p className="text-xs text-muted-foreground">Note: {sp.note}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
