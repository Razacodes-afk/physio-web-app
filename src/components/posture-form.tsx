"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addPosture, editPosture } from "@/server/actions/postures";
import { POSTURE_CATEGORIES } from "@/lib/validations/posture";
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

export interface PostureFormPosture {
  id: string;
  title: string;
  category: string;
  imagePath: string;
  description?: string | null;
  steps: string;
  defaultReps?: number | null;
  defaultSets?: number | null;
  defaultHoldSecs?: number | null;
  precautions?: string | null;
  shortInstruction?: string | null;
  shortInstructionUr?: string | null;
}

type FormValues = {
  title: string;
  category: string;
  shortInstruction: string;
  shortInstructionUr: string;
  description: string;
  steps: string;
  precautions: string;
  defaultReps: string;
  defaultSets: string;
  defaultHoldSecs: string;
};

const EMPTY: FormValues = {
  title: "",
  category: "",
  shortInstruction: "",
  shortInstructionUr: "",
  description: "",
  steps: "",
  precautions: "",
  defaultReps: "",
  defaultSets: "",
  defaultHoldSecs: "",
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function toValues(p: PostureFormPosture): FormValues {
  return {
    title: p.title,
    category: p.category,
    shortInstruction: p.shortInstruction ?? "",
    shortInstructionUr: p.shortInstructionUr ?? "",
    description: p.description ?? "",
    steps: p.steps,
    precautions: p.precautions ?? "",
    defaultReps: p.defaultReps != null ? String(p.defaultReps) : "",
    defaultSets: p.defaultSets != null ? String(p.defaultSets) : "",
    defaultHoldSecs: p.defaultHoldSecs != null ? String(p.defaultHoldSecs) : "",
  };
}

export function PostureForm({ posture }: { posture?: PostureFormPosture }) {
  const router = useRouter();
  const isEdit = Boolean(posture?.id);
  const [values, setValues] = useState<FormValues>(() =>
    posture ? toValues(posture) : { ...EMPTY },
  );
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function setField<K extends keyof FormValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.currentTarget.files?.[0] ?? null;
    if (preview) URL.revokeObjectURL(preview);
    if (f && f.size > MAX_IMAGE_BYTES) {
      setError("Image is too large. Please choose a photo under 10 MB.");
      setFile(null);
      setPreview(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setError(null);
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!isEdit && !file) {
      setError("An image is required for a posture");
      return;
    }
    setPending(true);

    const fd = new FormData();
    (Object.keys(values) as (keyof FormValues)[]).forEach((k) =>
      fd.append(k, values[k]),
    );
    if (file) fd.append("image", file);

    try {
      const res = isEdit
        ? await editPosture(posture!.id, fd)
        : await addPosture(fd);
      setPending(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(isEdit ? "Posture updated." : "Posture created.");
      router.push("/postures");
      router.refresh();
    } catch {
      setPending(false);
      setError("Something went wrong. The photo may be too large. Please try again.");
    }
  }

  const shownImage = preview ?? (isEdit ? posture!.imagePath : null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEdit ? "Edit posture" : "New posture"}</CardTitle>
        <CardDescription>
          {isEdit
            ? "Changes apply to future sessions. Past print sheets keep their saved text."
            : "Add an exercise to your library."}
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
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                required
                minLength={2}
                maxLength={120}
                value={values.title}
                onChange={(e) => setField("title", e.currentTarget.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="category">Category</Label>
              <Select
                id="category"
                required
                value={values.category}
                onChange={(e) => setField("category", e.currentTarget.value)}
              >
                <option value="">Select…</option>
                {POSTURE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="image">
                Photo {isEdit ? "(leave empty to keep the current one)" : ""}
              </Label>
              <Input
                id="image"
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onFileChange}
              />
            </div>

            {shownImage && (
              <div className="md:col-span-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- local upload preview */}
                <img
                  src={shownImage}
                  alt="Posture preview"
                  className="h-40 w-40 rounded-md border object-cover"
                />
              </div>
            )}

            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="shortInstruction">
                Short instruction for the print sheet ({values.shortInstruction.length}/70)
              </Label>
              <Input
                id="shortInstruction"
                maxLength={70}
                placeholder="Lie on back, knees bent. Press lower back into floor."
                value={values.shortInstruction}
                onChange={(e) => setField("shortInstruction", e.currentTarget.value)}
              />
            </div>

            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="shortInstructionUr">
                Urdu instruction, optional ({values.shortInstructionUr.length}/120)
              </Label>
              <Input
                id="shortInstructionUr"
                dir="rtl"
                maxLength={120}
                value={values.shortInstructionUr}
                onChange={(e) => setField("shortInstructionUr", e.currentTarget.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="defaultReps">Default reps</Label>
              <Input
                id="defaultReps"
                type="number"
                min="0"
                max="9999"
                value={values.defaultReps}
                onChange={(e) => setField("defaultReps", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="defaultSets">Default sets</Label>
              <Input
                id="defaultSets"
                type="number"
                min="0"
                max="999"
                value={values.defaultSets}
                onChange={(e) => setField("defaultSets", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="defaultHoldSecs">Default hold (seconds)</Label>
              <Input
                id="defaultHoldSecs"
                type="number"
                min="0"
                max="9999"
                value={values.defaultHoldSecs}
                onChange={(e) => setField("defaultHoldSecs", e.currentTarget.value)}
              />
            </div>

            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="steps">Steps</Label>
              <Textarea
                id="steps"
                required
                maxLength={4000}
                value={values.steps}
                onChange={(e) => setField("steps", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                maxLength={1000}
                value={values.description}
                onChange={(e) => setField("description", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="precautions">Precautions</Label>
              <Textarea
                id="precautions"
                maxLength={1000}
                value={values.precautions}
                onChange={(e) => setField("precautions", e.currentTarget.value)}
              />
            </div>
          </div>

          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : isEdit ? "Save changes" : "Create posture"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
