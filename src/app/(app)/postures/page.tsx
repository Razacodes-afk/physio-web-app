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
import { Select } from "@/components/ui/select";
import { PostureCardActions } from "@/components/posture-card-actions";
import { POSTURE_CATEGORIES } from "@/lib/validations/posture";
import { getPostures } from "@/server/actions/postures";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function PosturesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; inactive?: string }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const showInactive = sp.inactive === "1";

  const postures = await getPostures({ q, category, includeInactive: showInactive });
  const filtered = Boolean(q || category);

  return (
    <Card>
      <CardHeader className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <CardTitle>Postures</CardTitle>
          <CardDescription>
            {postures.length} posture{postures.length !== 1 ? "s" : ""} in your library.
          </CardDescription>
        </div>
        <Link href="/postures/new">
          <Button>New posture</Button>
        </Link>
      </CardHeader>
      <CardContent>
        <form action="/postures" method="get" className="mb-6 flex flex-wrap items-center gap-2">
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search postures…"
            aria-label="Search postures"
            className="w-full max-w-xs"
          />
          <Select
            name="category"
            defaultValue={category}
            aria-label="Category"
            className="w-auto min-w-40"
          >
            <option value="">All categories</option>
            {POSTURE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {cap(c)}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="inactive"
              value="1"
              defaultChecked={showInactive}
            />
            Show inactive
          </label>
          <Button type="submit">Filter</Button>
          {(filtered || showInactive) && (
            <Link href="/postures">
              <Button variant="outline" size="sm">
                Clear
              </Button>
            </Link>
          )}
        </form>

        {postures.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <p className="mb-4 text-sm text-muted-foreground">
              {filtered ? "No postures match your search." : "No postures yet."}
            </p>
            {!filtered && (
              <Link href="/postures/new">
                <Button>New posture</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {postures.map((p) => {
              const chips = [
                p.defaultReps != null ? `${p.defaultReps} reps` : null,
                p.defaultSets != null ? `${p.defaultSets} sets` : null,
                p.defaultHoldSecs != null ? `${p.defaultHoldSecs}s hold` : null,
              ].filter(Boolean) as string[];
              return (
                <div
                  key={p.id}
                  className={`overflow-hidden rounded-xl border bg-card ${
                    p.isActive ? "" : "opacity-70"
                  }`}
                >
                  <Link href={`/postures/${p.id}/edit`} className="block">
                    <div className="aspect-[4/3] bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local uploads */}
                      <img
                        src={p.imagePath}
                        alt={p.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </Link>
                  <div className="space-y-3 p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/postures/${p.id}/edit`}
                          className="font-medium hover:underline"
                        >
                          {p.title}
                        </Link>
                        {!p.isActive && <Badge variant="secondary">Inactive</Badge>}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">{cap(p.category)}</Badge>
                        {chips.map((c) => (
                          <span key={c} className="text-xs text-muted-foreground">
                            {c}
                          </span>
                        ))}
                      </div>
                      {p.shortInstruction && (
                        <p className="mt-2 text-sm text-muted-foreground">
                          {p.shortInstruction}
                        </p>
                      )}
                    </div>
                    <PostureCardActions id={p.id} title={p.title} isActive={p.isActive} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
