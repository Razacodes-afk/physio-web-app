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
import { fmtDate } from "@/lib/utils";
import { getPatients } from "@/server/actions/patients";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 20;

  const result = await getPatients({ q, page, pageSize });
  const { rows, total, pageCount } = result;

  const isEmpty = total === 0;

  return (
    <Card>
      <CardHeader className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <CardTitle>Patients</CardTitle>
          <CardDescription>
            {total} patient{total !== 1 ? "s" : ""}
            {q ? ` matching “${q}”` : ""}.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/patients/new">
            <Button>New patient</Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <form
          action="/patients"
          method="get"
          className="mb-4 flex items-center gap-2"
        >
          <Input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Search by name, phone or code…"
            className="w-full max-w-xs sm:max-w-md"
            aria-label="Search patients"
          />
          <Button type="submit">Search</Button>
          {q && (
            <Link href="/patients">
              <Button variant="outline" size="sm">
                Clear
              </Button>
            </Link>
          )}
        </form>
        {isEmpty ? (
          <EmptyState q={q} />
        ) : rows.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No patients on this page.
            </p>
            <Link href="/patients" className="mt-2 inline-block">
              <Button variant="outline" size="sm">
                Back to first page
              </Button>
            </Link>
          </div>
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.code}</TableCell>
                    <TableCell>{p.fullName}</TableCell>
                    <TableCell>
                      {p.gender ? (
                        <Badge variant="outline">{p.gender}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{p.age ?? "—"}</TableCell>
                    <TableCell>{p.phone ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {p.totalSessions}
                    </TableCell>
                    <TableCell>{fmtDate(p.lastVisit)}</TableCell>
                  </TableRow>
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

function EmptyState({ q }: { q: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="mb-4 text-sm text-muted-foreground">
        {q ? `No patients match “${q}”.` : "No patients yet."}
      </p>
      {q ? (
        <Link href="/patients">
          <Button variant="outline" size="sm">
            Clear search
          </Button>
        </Link>
      ) : (
        <>
          <p className="mb-6 text-sm text-muted-foreground">
            Create your first patient to get started.
          </p>
          <Link href="/patients/new">
            <Button>New patient</Button>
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
}: {
  page: number;
  pageCount: number;
  q: string;
}) {
  if (pageCount <= 1) return null;
  const prevDisabled = page <= 1;
  const nextDisabled = page >= pageCount;

  return (
    <div className="mt-4 flex items-center justify-between gap-2">
      {prevDisabled ? (
        <Button variant="outline" size="sm" disabled>
          Previous
        </Button>
      ) : (
        <Link href={pageUrl(q, page - 1)}>
          <Button variant="outline" size="sm">
            Previous
          </Button>
        </Link>
      )}
      <span className="text-xs text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      {nextDisabled ? (
        <Button variant="outline" size="sm" disabled>
          Next
        </Button>
      ) : (
        <Link href={pageUrl(q, page + 1)}>
          <Button variant="outline" size="sm">
            Next
          </Button>
        </Link>
      )}
    </div>
  );
}

function pageUrl(q: string, page: number): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/patients?${qs}` : "/patients";
}