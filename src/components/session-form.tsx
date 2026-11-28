"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addSession, editSession } from "@/server/actions/sessions";
import { MAX_POSTURES_PER_SESSION } from "@/lib/validations/session";
import { Alert, toast } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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

export interface LibraryPosture {
  id: string;
  title: string;
  category: string;
  imagePath: string;
  shortInstruction: string | null;
  defaultReps: number | null;
  defaultSets: number | null;
  defaultHoldSecs: number | null;
}

export interface SessionRow {
  postureId: string;
  title: string;
  imagePath: string;
  reps: string;
  repsUnit: string;
  sets: string;
  holdSecs: string;
  timesPerDay: string;
  note: string;
}

export interface SessionInit {
  id: string;
  date: string;
  chiefComplaint: string;
  painScore: string;
  prescription: string;
  adviceLine: string;
  nextVisitDate: string;
  fee: string;
  discount?: string;
  isPaid: boolean;
  rows: SessionRow[];
}

const UNITS = ["times", "each leg", "each side"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function getTomorrowStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

type Values = {
  date: string;
  chiefComplaint: string;
  painScore: string;
  prescription: string;
  adviceLine: string;
  nextVisitDate: string;
  fee: string;
  discount: string;
  isPaid: boolean;
};

export function SessionForm({
  patient,
  sessionNo,
  defaultFee,
  today,
  library,
  lastRows,
  session,
  discountType = "cash",
  currency = "PKR",
}: {
  patient: { id: string; fullName: string; code: string };
  sessionNo: number;
  defaultFee: number;
  today: string;
  library: LibraryPosture[];
  lastRows: SessionRow[];
  session?: SessionInit;
  discountType?: "cash" | "percentage";
  currency?: string;
}) {
  const router = useRouter();
  const isEdit = Boolean(session);
  const minNextVisit = getTomorrowStr();

  const [values, setValues] = useState<Values>(() => {
    if (session) {
      const savedTotal = Number(session.fee) || 0;
      const savedDiscount = Number(session.discount) || 0;
      const baseFee = savedDiscount > 0 ? savedTotal + savedDiscount : savedTotal;
      const initialDiscount =
        savedDiscount <= 0
          ? ""
          : discountType === "percentage" && baseFee > 0
            ? String(Math.min(100, Math.round((savedDiscount / baseFee) * 100)))
            : String(savedDiscount);
      return {
        date: session.date,
        chiefComplaint: session.chiefComplaint,
        painScore: session.painScore,
        prescription: session.prescription,
        adviceLine: session.adviceLine,
        nextVisitDate: session.nextVisitDate,
        fee: String(baseFee),
        discount: initialDiscount,
        isPaid: session.isPaid,
      };
    }
    return {
      date: today,
      chiefComplaint: "",
      painScore: "",
      prescription: "",
      adviceLine: "",
      nextVisitDate: "",
      fee: String(defaultFee),
      discount: "",
      isPaid: false,
    };
  });
  const [rows, setRows] = useState<SessionRow[]>(session?.rows ?? []);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const numericFee = Math.max(0, Math.floor(Number(values.fee) || 0));
  const rawDiscountInput = Math.max(0, Number(values.discount) || 0);
  const discountPct =
    discountType === "percentage" ? Math.min(100, rawDiscountInput) : 0;
  const numericDiscount =
    discountType === "percentage"
      ? Math.min(numericFee, Math.round((numericFee * discountPct) / 100))
      : Math.floor(rawDiscountInput);
  const totalFee = Math.max(0, numericFee - numericDiscount);

  function setField<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function updateRow(i: number, patch: Partial<SessionRow>) {
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  function move(i: number, dir: -1 | 1) {
    setRows((rs) => {
      const j = i + dir;
      if (j < 0 || j >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function addPosture(p: LibraryPosture) {
    if (rows.length >= MAX_POSTURES_PER_SESSION) return;
    if (rows.some((r) => r.postureId === p.id)) return;
    setRows((rs) => [
      ...rs,
      {
        postureId: p.id,
        title: p.title,
        imagePath: p.imagePath,
        reps: p.defaultReps != null ? String(p.defaultReps) : "",
        repsUnit: "times",
        sets: p.defaultSets != null ? String(p.defaultSets) : "",
        holdSecs: p.defaultHoldSecs != null ? String(p.defaultHoldSecs) : "",
        timesPerDay: "2",
        note: "",
      },
    ]);
  }

  const categories = Array.from(new Set(library.map((p) => p.category))).sort();
  const q = search.trim().toLowerCase();
  const filtered = library.filter(
    (p) =>
      (!cat || p.category === cat) &&
      (!q || p.title.toLowerCase().includes(q)),
  );
  const atMax = rows.length >= MAX_POSTURES_PER_SESSION;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void save(false);
  }

  async function save(printAfter: boolean) {
    setError(null);
    if (rows.length === 0) {
      setError("Select at least one posture");
      return;
    }
    if (values.nextVisitDate && values.nextVisitDate < minNextVisit) {
      setError("Next visit date must be a future date");
      return;
    }
    if (discountType === "percentage" && rawDiscountInput > 100) {
      setError("Discount percentage cannot be greater than 100%");
      return;
    }
    if (numericDiscount > numericFee) {
      setError("Discount cannot be greater than the fee");
      return;
    }
    setPending(true);

    const fd = new FormData();
    fd.append("patientId", patient.id);
    fd.append("date", values.date);
    fd.append("chiefComplaint", values.chiefComplaint);
    fd.append("painScore", values.painScore);
    fd.append("prescription", values.prescription);
    fd.append("adviceLine", values.adviceLine);
    fd.append("nextVisitDate", values.nextVisitDate);
    fd.append("fee", String(numericFee));
    fd.append("discount", String(numericDiscount));
    if (values.isPaid) fd.append("isPaid", "on");
    rows.forEach((r, i) => {
      fd.append(`posture[${i}][postureId]`, r.postureId);
      fd.append(`posture[${i}][reps]`, r.reps);
      fd.append(`posture[${i}][repsUnit]`, r.repsUnit);
      fd.append(`posture[${i}][sets]`, r.sets);
      fd.append(`posture[${i}][holdSecs]`, r.holdSecs);
      fd.append(`posture[${i}][timesPerDay]`, r.timesPerDay);
      fd.append(`posture[${i}][note]`, r.note);
      fd.append(`posture[${i}][sortOrder]`, String(i));
    });

    try {
      const res = session
        ? await editSession(session.id, fd)
        : await addSession(fd);
      setPending(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const saved = res.data as { id: string };
      toast.success(isEdit ? "Session updated." : "Session saved.");
      router.push(
        printAfter
          ? `/sessions/${saved.id}/print?auto=1`
          : `/patients/${patient.id}/sessions/${saved.id}`,
      );
      router.refresh();
    } catch {
      setPending(false);
      setError("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {isEdit ? "Edit session" : "New session"} · Session {sessionNo}
          </CardTitle>
          <CardDescription>
            {patient.fullName} ({patient.code})
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="error" className="mb-4">
              {error}
            </Alert>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                required
                value={values.date}
                onChange={(e) => setField("date", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="painScore">Pain score (0–10)</Label>
              <Select
                id="painScore"
                value={values.painScore}
                onChange={(e) => setField("painScore", e.currentTarget.value)}
              >
                <option value="">—</option>
                {Array.from({ length: 11 }, (_, n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="chiefComplaint">Problem / chief complaint</Label>
              <Input
                id="chiefComplaint"
                maxLength={500}
                value={values.chiefComplaint}
                onChange={(e) => setField("chiefComplaint", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="prescription">Prescription</Label>
              <Textarea
                id="prescription"
                maxLength={4000}
                value={values.prescription}
                onChange={(e) => setField("prescription", e.currentTarget.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Home exercises</CardTitle>
              <CardDescription>
                {rows.length} of {MAX_POSTURES_PER_SESSION} selected. These print on the patient’s sheet.
              </CardDescription>
            </div>
            {!isEdit && lastRows.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRows(lastRows.slice(0, MAX_POSTURES_PER_SESSION))}
              >
                Copy from last session
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {rows.length > 0 && (
            <ol className="space-y-3">
              {rows.map((r, i) => (
                <li key={r.postureId} className="rounded-lg border p-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                      {i + 1}
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element -- local uploads */}
                    <img
                      src={r.imagePath}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-md border object-cover"
                    />
                    <p className="min-w-0 flex-1 truncate font-medium">{r.title}</p>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label="Move up"
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label="Move down"
                        disabled={i === rows.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        ↓
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          setRows((rs) => rs.filter((_, idx) => idx !== i))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Reps</Label>
                      <Input
                        type="number"
                        min="0"
                        max="9999"
                        value={r.reps}
                        onChange={(e) => updateRow(i, { reps: e.currentTarget.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Reps unit</Label>
                      <Select
                        value={r.repsUnit}
                        onChange={(e) => updateRow(i, { repsUnit: e.currentTarget.value })}
                      >
                        <option value="">—</option>
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Sets</Label>
                      <Input
                        type="number"
                        min="0"
                        max="999"
                        value={r.sets}
                        onChange={(e) => updateRow(i, { sets: e.currentTarget.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Hold (sec)</Label>
                      <Input
                        type="number"
                        min="0"
                        max="9999"
                        value={r.holdSecs}
                        onChange={(e) => updateRow(i, { holdSecs: e.currentTarget.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Times a day</Label>
                      <Input
                        type="number"
                        min="0"
                        max="99"
                        value={r.timesPerDay}
                        onChange={(e) => updateRow(i, { timesPerDay: e.currentTarget.value })}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <div>
            <p className="mb-2 text-sm font-medium">
              {atMax ? "Maximum reached. Remove one to add another." : "Add from library"}
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              <Input
                placeholder="Search postures…"
                aria-label="Search postures"
                className="w-full max-w-xs"
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
              />
              <Select
                aria-label="Category"
                className="w-auto min-w-40"
                value={cat}
                onChange={(e) => setCat(e.currentTarget.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {cap(c)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2">
              {filtered.length === 0 && (
                <p className="py-6 text-sm text-muted-foreground">No postures match.</p>
              )}
              {filtered.map((p) => {
                const added = rows.some((r) => r.postureId === p.id);
                return (
                  <div key={p.id} className="flex items-center gap-3 rounded-lg border p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local uploads */}
                    <img
                      src={p.imagePath}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-md border object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.title}</p>
                      <Badge variant="outline">{cap(p.category)}</Badge>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={added ? "secondary" : "outline"}
                      disabled={added || atMax}
                      onClick={() => addPosture(p)}
                    >
                      {added ? "Added" : "Add"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Advice, next visit and fee</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label htmlFor="adviceLine">
              Advice line for the sheet ({values.adviceLine.length}/140)
            </Label>
            <Input
              id="adviceLine"
              maxLength={200}
              placeholder="Do exercises slowly, 2 times a day. Stop if pain gets sharp."
              value={values.adviceLine}
              onChange={(e) => setField("adviceLine", e.currentTarget.value)}
            />
            {values.adviceLine.length > 140 && (
              <p className="text-xs text-amber-600">
                Longer than 140 characters. It will be shortened on the print sheet.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label htmlFor="nextVisitDate">Next visit (future date only)</Label>
            <Input
              id="nextVisitDate"
              type="date"
              min={minNextVisit}
              value={values.nextVisitDate}
              onChange={(e) => setField("nextVisitDate", e.currentTarget.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="fee">Fee ({currency})</Label>
            <Input
              id="fee"
              type="number"
              min="0"
              max="1000000"
              value={values.fee}
              onChange={(e) => setField("fee", e.currentTarget.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="discount">
              {discountType === "percentage" ? "Discount (%)" : `Discount (${currency})`}
            </Label>
            <Input
              id="discount"
              type="number"
              min="0"
              max={discountType === "percentage" ? 100 : numericFee}
              placeholder="0"
              value={values.discount}
              onChange={(e) => setField("discount", e.currentTarget.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-4 py-3 md:col-span-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={values.isPaid}
                onChange={(e) => setField("isPaid", e.currentTarget.checked)}
              />
              Paid
            </label>
            <div className="text-right">
              {numericDiscount > 0 && (
                <p className="text-xs text-muted-foreground">
                  Fee {numericFee.toLocaleString()} −{" "}
                  {discountType === "percentage"
                    ? `${discountPct}% (${numericDiscount.toLocaleString()})`
                    : numericDiscount.toLocaleString()}
                </p>
              )}
              <p className="text-base font-semibold">
                Total: {totalFee.toLocaleString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : isEdit ? "Save changes" : "Save session"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => void save(true)}
        >
          Save &amp; Print
        </Button>
      </div>
    </form>
  );
}