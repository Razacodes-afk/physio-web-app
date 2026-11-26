import Link from "next/link";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PatientRowActions, RestorePatientButton } from "@/components/patient-actions";
import { ClickableRow } from "@/components/clickable-row";
import { patientAge } from "@/lib/age";
import { fmtDate } from "@/lib/utils";
import { getPatients, purgeDeletedPatients } from "@/server/actions/patients";

const PATIENT_ROW_TINTS = [
  "bg-[#eef8f7]/80 hover:bg-[#e2f3f1] backdrop-blur-xs shadow-none dark:bg-teal-950/40 dark:hover:bg-teal-950/60",
  "bg-[#f2f7fd]/80 hover:bg-[#e6f0fc] backdrop-blur-xs shadow-none dark:bg-sky-950/40 dark:hover:bg-sky-950/60",
  "bg-[#fffbeb]/85 hover:bg-[#fef3c7] backdrop-blur-xs shadow-none dark:bg-amber-950/40 dark:hover:bg-amber-950/60",
  "bg-[#effaf2]/80 hover:bg-[#e2f5e8] backdrop-blur-xs shadow-none dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60",
  "bg-[#f6f3fd]/80 hover:bg-[#ede7fb] backdrop-blur-xs shadow-none dark:bg-violet-950/40 dark:hover:bg-violet-950/60",
  "bg-[#fdf2f4]/80 hover:bg-[#fbe4e9] backdrop-blur-xs shadow-none dark:bg-rose-950/40 dark:hover:bg-rose-950/60",
] as const;

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; deleted?: string }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const showDeleted = sp.deleted === "1";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  await purgeDeletedPatients();
  const { rows, total, pageCount } = await getPatients({
    q,
    page,
    pageSize: 20,
    deletedOnly: showDeleted,
  });

  return (
    <Card className="rounded-2xl shadow-none">
      <CardHeader className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <CardTitle className="text-xl">
            {showDeleted ? "Deleted patients" : "Patients"}
          </CardTitle>
          <CardDescription>
            {showDeleted
              ? "Deleted in the last 30 days. Restore them here."
              : `${total} patient${total !== 1 ? "s" : ""}${q ? ` matching “${q}”` : ""}.`}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Link href={showDeleted ? "/patients" : "/patients?deleted=1"}>
            <Button variant="outline" className="rounded-xl">
              {showDeleted ? "Back to patients" : "Deleted"}
            </Button>
          </Link>
          {!showDeleted && (
            <Link href="/patients/new">
              <Button className="rounded-xl">New patient</Button>
            </Link>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <form action="/patients" method="get" className="mb-4 flex items-center gap-2">
          {showDeleted && <input type="hidden" name="deleted" value="1" />}
          <Input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Search by name, phone or code…"
            className="w-full max-w-xs rounded-xl sm:max-w-md"
            aria-label="Search patients"
          />
          <Button type="submit" className="rounded-xl">
            Search
          </Button>
          {q && (
            <Link href={showDeleted ? "/patients?deleted=1" : "/patients"}>
              <Button variant="outline" size="sm" className="rounded-xl">
                Clear
              </Button>
            </Link>
          )}
        </form>

        {total === 0 ? (
          <EmptyState q={q} showDeleted={showDeleted} />
        ) : rows.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">No patients on this page.</p>
            <Link href="/patients" className="mt-2 inline-block">
              <Button variant="outline" size="sm" className="rounded-xl">
                Back to first page
              </Button>
            </Link>
          </div>
        ) : showDeleted ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Deleted on</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p, idx) => (
                  <TableRow
                    key={p.id}
                    className={PATIENT_ROW_TINTS[idx % PATIENT_ROW_TINTS.length]}
                  >
                    <TableCell className="font-medium">{p.code}</TableCell>
                    <TableCell className="max-w-[16rem] truncate">{p.fullName}</TableCell>
                    <TableCell>{p.phone ?? "—"}</TableCell>
                    <TableCell>{fmtDate(p.deletedAt)}</TableCell>
                    <TableCell>
                      <RestorePatientButton id={p.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination page={page} pageCount={pageCount} q={q} deleted />
          </>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="text-right">Sessions</TableHead>
                  <TableHead>Last visit</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p, idx) => (
                  <ClickableRow
                    key={p.id}
                    href={`/patients/${p.id}`}
                    className={PATIENT_ROW_TINTS[idx % PATIENT_ROW_TINTS.length]}
                  >
                    <TableCell className="font-medium">{p.code}</TableCell>
                    <TableCell className="max-w-[16rem] truncate">
                      <Link
                        href={`/patients/${p.id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {p.fullName}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {p.gender ? (
                        <Badge variant="outline" className="bg-white/70 dark:bg-black/20">
                          {p.gender}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{patientAge(p.dateOfBirth, p.age) ?? "—"}</TableCell>
                    <TableCell>{p.phone ?? "—"}</TableCell>
                    <TableCell className="text-right">{p.totalSessions}</TableCell>
                    <TableCell>{fmtDate(p.lastVisit)}</TableCell>
                    <TableCell>
                      <PatientRowActions id={p.id} name={p.fullName} />
                    </TableCell>
                  </ClickableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination page={page} pageCount={pageCount} q={q} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({ q, showDeleted }: { q: string; showDeleted: boolean }) {
  if (showDeleted) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        {q ? `No deleted patients match “${q}”.` : "No deleted patients in the last 30 days."}
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="mb-4 text-sm text-muted-foreground">
        {q ? `No patients match “${q}”.` : "No patients yet."}
      </p>
      {q ? (
        <Link href="/patients">
          <Button variant="outline" size="sm" className="rounded-xl">
            Clear search
          </Button>
        </Link>
      ) : (
        <>
          <p className="mb-6 text-sm text-muted-foreground">
            Create your first patient to get started.
          </p>
          <Link href="/patients/new">
            <Button className="rounded-xl">New patient</Button>
          </Link>
        </>
      )}
    </div>
  );
}

function Pagination({
  page,
  pageCount,
  q,
  deleted = false,
}: {
  page: number;
  pageCount: number;
  q: string;
  deleted?: boolean;
}) {
  if (pageCount <= 1) return null;
  const prevDisabled = page <= 1;
  const nextDisabled = page >= pageCount;
  return (
    <div className="mt-4 flex items-center justify-between gap-2">
      {prevDisabled ? (
        <Button variant="outline" size="sm" disabled className="rounded-xl">
          Previous
        </Button>
      ) : (
        <Link href={pageUrl(q, page - 1, deleted)}>
          <Button variant="outline" size="sm" className="rounded-xl">
            Previous
          </Button>
        </Link>
      )}
      <span className="text-xs text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      {nextDisabled ? (
        <Button variant="outline" size="sm" disabled className="rounded-xl">
          Next
        </Button>
      ) : (
        <Link href={pageUrl(q, page + 1, deleted)}>
          <Button variant="outline" size="sm" className="rounded-xl">
            Next
          </Button>
        </Link>
      )}
    </div>
  );
}

function pageUrl(q: string, page: number, deleted: boolean): string {
  const params = new URLSearchParams();
  if (deleted) params.set("deleted", "1");
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/patients?${qs}` : "/patients";
}