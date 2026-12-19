"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, Check, ChevronDown, Download, FileSpreadsheet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { ReportType } from "@/server/services/dashboard";

export interface ExportPatientOption {
  id: string;
  code: string;
  fullName: string;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatPatientLabel(p: ExportPatientOption): string {
  return `${p.code} — ${p.fullName}`;
}

export function ExportReportModal({
  patients,
}: {
  patients: ExportPatientOption[];
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ReportType>("sessions");
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");
  const [patientQuery, setPatientQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const pickerRef = useRef<HTMLDivElement>(null);
  const needsPatient = type === "patient_sessions" || type === "patient_profile";

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === patientId) ?? null,
    [patients, patientId],
  );

  const filteredPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return patients.slice(0, 50);
    return patients
      .filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q),
      )
      .slice(0, 50);
  }, [patients, patientQuery]);

  useEffect(() => {
    if (!dropdownOpen) return;
    function handleOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        if (selectedPatient) {
          setPatientQuery(formatPatientLabel(selectedPatient));
        }
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [dropdownOpen, selectedPatient]);

  function openModal() {
    if (selectedPatient) {
      setPatientQuery(formatPatientLabel(selectedPatient));
    } else if (patients[0]) {
      setPatientId(patients[0].id);
      setPatientQuery(formatPatientLabel(patients[0]));
    }
    setDropdownOpen(false);
    setOpen(true);
  }

  function selectPatient(p: ExportPatientOption) {
    setPatientId(p.id);
    setPatientQuery(formatPatientLabel(p));
    setDropdownOpen(false);
  }

  const downloadUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("type", type);
    if (needsPatient && patientId) params.set("patientId", patientId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return `/api/export/report?${params.toString()}`;
  }, [type, needsPatient, patientId, from, to]);

  function applyPreset(preset: "today" | "month" | "year" | "all") {
    const now = new Date();
    if (preset === "all") {
      setFrom("");
      setTo("");
      return;
    }
    if (preset === "today") {
      const today = toIsoDate(now);
      setFrom(today);
      setTo(today);
      return;
    }
    if (preset === "month") {
      setFrom(toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)));
      setTo(toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
      return;
    }
    setFrom(toIsoDate(new Date(now.getFullYear(), 0, 1)));
    setTo(toIsoDate(new Date(now.getFullYear(), 11, 31)));
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="flex w-full items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-left text-sm font-medium text-teal-950 transition-colors hover:bg-teal-100/80 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-100"
      >
        <span className="flex items-center gap-2.5">
          <FileSpreadsheet className="h-4 w-4 text-teal-700 dark:text-teal-300" />
          Export CSV report (sessions, patients, income, unpaid)
        </span>
        <span className="rounded-lg bg-white/80 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-900/60 dark:text-teal-200">
          Configure
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border bg-background p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="export-modal-title" className="text-lg font-semibold">
                  Export CSV report
                </h3>
                <p className="text-xs text-muted-foreground">
                  Choose what to export and optional calendar dates.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close export modal"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="report-type">Report type</Label>
                <Select
                  id="report-type"
                  value={type}
                  onChange={(e) => setType(e.currentTarget.value as ReportType)}
                >
                  <option value="sessions">All sessions</option>
                  <option value="patient_sessions">Specific patient — sessions</option>
                  <option value="patients">All patients</option>
                  <option value="patient_profile">Specific patient — summary</option>
                  <option value="income">Income (paid sessions)</option>
                  <option value="unpaid">Unpaid sessions</option>
                </Select>
              </div>

              {needsPatient && (
                <div ref={pickerRef} className="relative space-y-1.5">
                  <Label htmlFor="report-patient">Patient</Label>
                  <div className="relative">
                    <Input
                      id="report-patient"
                      type="text"
                      autoComplete="off"
                      placeholder="Type name or PT code to search…"
                      value={patientQuery}
                      onFocus={() => {
                        setPatientQuery("");
                        setDropdownOpen(true);
                      }}
                      onChange={(e) => {
                        setPatientQuery(e.currentTarget.value);
                        setDropdownOpen(true);
                      }}
                      className="pr-9"
                    />
                    <button
                      type="button"
                      aria-label="Toggle patient list"
                      onClick={() => setDropdownOpen((o) => !o)}
                      className="absolute inset-y-0 right-0 flex items-center px-2.5 text-muted-foreground hover:text-foreground"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>

                  {dropdownOpen && (
                    <div
                      role="listbox"
                      aria-label="Matching patients"
                      className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border bg-popover p-1 shadow-lg"
                    >
                      {filteredPatients.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-muted-foreground">
                          No matching patients.
                        </div>
                      ) : (
                        filteredPatients.map((p) => {
                          const active = p.id === patientId;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => selectPatient(p)}
                              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                active
                                  ? "bg-teal-50 font-medium text-teal-900 dark:bg-teal-950/60 dark:text-teal-100"
                                  : "hover:bg-muted"
                              }`}
                            >
                              <span className="truncate">
                                <span className="font-medium">{p.code}</span> —{" "}
                                {p.fullName}
                              </span>
                              {active && <Check className="h-4 w-4 shrink-0 text-teal-700" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Timeline (calendar)
                  </Label>
                  <div className="flex flex-wrap gap-1">
                    {(["today", "month", "year", "all"] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        {preset === "all" ? "All time" : preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="report-from" className="text-xs text-muted-foreground">
                      From
                    </Label>
                    <Input
                      id="report-from"
                      type="date"
                      value={from}
                      onChange={(e) => setFrom(e.currentTarget.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="report-to" className="text-xs text-muted-foreground">
                      To
                    </Label>
                    <Input
                      id="report-to"
                      type="date"
                      value={to}
                      onChange={(e) => setTo(e.currentTarget.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <a
                href={downloadUrl}
                download
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Download className="h-4 w-4" />
                Download CSV
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}