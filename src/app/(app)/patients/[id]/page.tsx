import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PatientActions } from "@/components/patient-actions";
import { patientAge } from "@/lib/age";
import { fmtDate } from "@/lib/utils";
import { getPatientById } from "@/server/actions/patients";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium break-words">{value || "—"}</p>
    </div>
  );
}

export default async function PatientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await getPatientById(id);
  if (!patient) notFound();
  if (patient.deletedAt) redirect("/patients?deleted=1");

  const age = patientAge(patient.dateOfBirth, patient.age);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
          <div className="min-w-0">
            <CardTitle className="break-words">{patient.fullName}</CardTitle>
            <CardDescription>{patient.code}</CardDescription>
          </div>
          <PatientActions id={patient.id} name={patient.fullName} />
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Gender" value={patient.gender} />
          <Field label="Age" value={age} />
          <Field
            label="Date of birth"
            value={patient.dateOfBirth ? fmtDate(patient.dateOfBirth) : null}
          />
          <Field label="Phone" value={patient.phone} />
          <Field label="Occupation" value={patient.occupation} />
          <Field label="Address" value={patient.address} />
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Medical history" value={patient.medicalHistory} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Notes" value={patient.notes} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>Newest first.</CardDescription>
        </CardHeader>
        <CardContent>
          {patient.sessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No sessions yet
            </p>
          ) : (
            <ul className="space-y-3">
              {patient.sessions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/patients/${patient.id}/sessions/${s.id}`}
                    className="block rounded-md border p-3 hover:bg-secondary/60"
                  >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      Session {s.sessionNo} · {fmtDate(s.date)}
                    </p>
                    <div className="flex items-center gap-2">
                      {s.painScore != null && (
                        <Badge variant="outline">Pain {s.painScore}/10</Badge>
                      )}
                      <Badge variant={s.isPaid ? "success" : "secondary"}>
                        {s.isPaid ? "Paid" : "Unpaid"}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {s.chiefComplaint || "No complaint recorded"} · {s.postures.length}{" "}
                    posture{s.postures.length !== 1 ? "s" : ""} · Fee {s.fee}
                  </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
