import { notFound } from "next/navigation";
import { PatientForm } from "@/components/patient-form";
import { getPatientById } from "@/server/actions/patients";

export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await getPatientById(id);
  if (!patient || patient.deletedAt) notFound();
  return <PatientForm patient={patient} />;
}
