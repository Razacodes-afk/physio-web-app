import { db } from "@/lib/db";

export type AuditEntity = "Patient" | "Session" | "Posture" | "Settings" | "User";
export type AuditAction = "CREATE" | "UPDATE" | "DELETE";

/**
 * Append-only audit trail (NFR-S7). Called from services, never from UI.
 */
export async function audit(
  entity: AuditEntity,
  entityId: string,
  action: AuditAction,
  changes?: Record<string, unknown>,
): Promise<void> {
  await db.auditLog.create({
    data: {
      entity,
      entityId,
      action,
      changes: changes ? JSON.stringify(changes) : undefined,
    },
  });
}

/** Shallow JSON diff between two records, for the audit trail. */
export function diffRecords(
  prev: Record<string, unknown>,
  next: Record<string, unknown>,
): Record<string, { from: unknown; to: unknown }> {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const k of keys) {
    if (k === "updatedAt" || k === "createdAt") continue;
    const a = prev[k];
    const b = next[k];
    if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) {
      out[k] = { from: a ?? null, to: b ?? null };
    }
  }
  return out;
}
