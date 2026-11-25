"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addPatient, editPatient } from "@/server/actions/patients";
import { GENDERS } from "@/lib/validations/patient";
import { Alert, toast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export interface PatientFormPatient {
  id: string;
  code?: string;
  fullName: string;
  gender?: string | null;
  dateOfBirth?: Date | string | null;
  age?: number | null;
  phone?: string | null;
  address?: string | null;
  occupation?: string | null;
  medicalHistory?: string | null;
  notes?: string | null;
}

type FormValues = {
  fullName: string;
  gender: string;
  dateOfBirth: string;
  age: string;
  phone: string;
  address: string;
  occupation: string;
  medicalHistory: string;
  notes: string;
};

const EMPTY_VALUES: FormValues = {
  fullName: "",
  gender: "",
  dateOfBirth: "",
  age: "",
  phone: "",
  address: "",
  occupation: "",
  medicalHistory: "",
  notes: "",
};

function toDateInputValue(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function patientToValues(p: PatientFormPatient): FormValues {
  return {
    fullName: p.fullName ?? "",
    gender: p.gender ?? "",
    dateOfBirth: p.dateOfBirth ? toDateInputValue(p.dateOfBirth) : "",
    age: p.age != null ? String(p.age) : "",
    phone: p.phone ?? "",
    address: p.address ?? "",
    occupation: p.occupation ?? "",
    medicalHistory: p.medicalHistory ?? "",
    notes: p.notes ?? "",
  };
}

export function PatientForm({ patient }: { patient?: PatientFormPatient }) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(() =>
    patient ? patientToValues(patient) : { ...EMPTY_VALUES },
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isEdit = Boolean(patient?.id);

  function setField<K extends keyof FormValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    const fd = new FormData();
    fd.append("fullName", values.fullName);
    fd.append("gender", values.gender);
    fd.append("dateOfBirth", values.dateOfBirth);
    fd.append("age", values.age);
    fd.append("phone", values.phone);
    fd.append("address", values.address);
    fd.append("occupation", values.occupation);
    fd.append("medicalHistory", values.medicalHistory);
    fd.append("notes", values.notes);

    try {
      const res = isEdit
        ? await editPatient(patient!.id, fd)
        : await addPatient(fd);
      setPending(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const saved = res.data as { id: string };
      toast.success(isEdit ? "Patient updated." : "Patient created.");
      router.push(`/patients/${saved.id}`);
      router.refresh();
    } catch {
      setPending(false);
      setError("Something went wrong. Please try again.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEdit ? "Edit patient" : "New patient"}</CardTitle>
        <CardDescription>
          {isEdit
            ? "Update the patient's details below."
            : "Add a new patient to your clinic."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="error" className="mb-4">
            {error}
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                name="fullName"
                required
                minLength={2}
                maxLength={120}
                value={values.fullName}
                onChange={(e) => setField("fullName", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="gender">Gender</Label>
              <Select
                id="gender"
                name="gender"
                value={values.gender}
                onChange={(e) => setField("gender", e.currentTarget.value)}
              >
                <option value="">—</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="dateOfBirth">Date of birth</Label>
              <Input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                value={values.dateOfBirth}
                onChange={(e) => setField("dateOfBirth", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                name="age"
                type="number"
                min="0"
                max="150"
                value={values.age}
                onChange={(e) => setField("age", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={values.phone}
                onChange={(e) => setField("phone", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="occupation">Occupation</Label>
              <Input
                id="occupation"
                name="occupation"
                maxLength={120}
                value={values.occupation}
                onChange={(e) => setField("occupation", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                name="address"
                maxLength={300}
                value={values.address}
                onChange={(e) => setField("address", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="medicalHistory">Medical history</Label>
              <Textarea
                id="medicalHistory"
                name="medicalHistory"
                maxLength={2000}
                value={values.medicalHistory}
                onChange={(e) =>
                  setField("medicalHistory", e.currentTarget.value)
                }
              />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                maxLength={2000}
                value={values.notes}
                onChange={(e) => setField("notes", e.currentTarget.value)}
              />
            </div>
          </div>
          <Button type="submit" disabled={pending}>
            {pending
              ? isEdit
                ? "Saving…"
                : "Creating…"
              : isEdit
                ? "Save changes"
                : "Create patient"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
