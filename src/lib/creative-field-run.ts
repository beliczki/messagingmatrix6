// A run over the three text fields of a creative's content: headline,
// visual_keyword, copy_keyword (tasks/todo.md, 2026-11-30, slice 4). Slice 4
// writes them on every live Erste creative, which is a one-way door, so the way
// back is built and tested first: every row a run writes carries an audit row
// with the full row before and after and the run's id, and
// restoreCreativeFieldRun puts back, field by field, only what the run wrote and
// nobody has changed since.
//
// Every write goes through updateCreative: the version lock (a dialog that read
// the row before cannot save over it, and a row edited since the batch was
// listed is not overwritten) and the client scope. One transaction per row
// holds its read, its write and its audit row, so a failed audit leaves the row
// as it was.
import { and, asc, eq, gt, inArray, like, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, creatives, type Creative } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getCreative, updateCreative } from "@/lib/entities/creatives";

export const RUN_FIELDS = ["headline", "visualKeyword", "copyKeyword"] as const;
export type RunField = (typeof RUN_FIELDS)[number];
export type FieldValues = Partial<Record<RunField, string | null>>;

/** One creative of a batch: the version it was listed at, and the values to write. */
export type FieldChange = { id: number; version: number; set: FieldValues };

export type ApplyReport = {
  /** Written; on a dry run, would be written. */
  written: number[];
  /** Already holding the values: nothing to write. */
  unchanged: number[];
  /** Edited since the batch was listed (`now` null: gone): skipped, left as they are. */
  conflicts: { id: number; listed: number; now: number | null }[];
  /** Why the batch stopped before its end; null when it ran through. */
  stopped: string | null;
};

export type RestoreReport = {
  /** At least one field put back (dry run: would be). */
  restored: number[];
  /** Every field the run wrote is back at its value before the run already. */
  already: number[];
  /** A field changed since the run by someone else: left as it is. */
  conflicts: { id: number; field: RunField }[];
  /** The run wrote the creative, and it is no longer a creative of this client. */
  missing: number[];
};

export class CreativeFieldRunError extends Error {}

/** More conflicts than this share of the batch means the listing is stale: stop (CA). */
const MAX_CONFLICT_RATE = 0.01;
const PAGE = 500;
// No `_` or `%`: the run id goes into a LIKE pattern. No `"`: it sits in JSON.
const RUN_ID = /^[A-Za-z0-9.:-]+$/;

export function assertRunId(runId: string) {
  if (!RUN_ID.test(runId)) {
    throw new CreativeFieldRunError(`run id ${JSON.stringify(runId)}: only letters, digits, '.', ':' and '-'`);
  }
}

/** Matches the run id as its own key; JSON escapes a quote inside a value, so a value cannot match. */
function runPattern(runId: string) {
  return `%"runId":"${runId}"%`;
}

/** The audit row that claims a run id: one per run, written before the run's first write. */
const CLAIM_ACTION = "bulk_update";
const claimEntityId = (runId: string) => `run:${runId}`;

export async function runIdUsed(clientId: number, entityType: string, runId: string): Promise<boolean> {
  const rows = await db
    .select({ id: auditLog.id })
    .from(auditLog)
    .where(
      and(
        eq(auditLog.clientId, clientId),
        eq(auditLog.entityType, entityType),
        eq(auditLog.entityId, claimEntityId(runId)),
        eq(auditLog.action, CLAIM_ACTION),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/**
 * Take a run id for this client and entity type, once. Checking that an id is
 * unused is not enough: two runs started together would both pass the check
 * and write under one id, and the restore could not tell their rows apart. So
 * the claim takes a transaction-scoped advisory lock on the id, checks and
 * writes the claim row under it; a second claim of the same id waits for the
 * first to commit, then finds its row and is refused. Called outside a
 * transaction (the creative writer and its restore) the claim commits at once
 * and the id stays used whatever happens to the rows after it. Inside an
 * enclosing transaction (the share overlay and its restore) the lock is held
 * until that transaction ends, and a rollback gives the id back.
 */
export async function claimRun(
  clientId: number,
  entityType: string,
  runId: string,
  detail: Record<string, unknown>,
): Promise<void> {
  assertRunId(runId);
  await db.transaction(async () => {
    await db.execute(sql`select pg_advisory_xact_lock(hashtext(${`field-run:${clientId}:${entityType}:${runId}`}))`);
    if (await runIdUsed(clientId, entityType, runId)) {
      throw new CreativeFieldRunError(`run id ${runId} is already used`);
    }
    await writeAudit({
      clientId,
      userId: null,
      entityType,
      entityId: claimEntityId(runId),
      action: CLAIM_ACTION,
      after: { ...detail, runId },
      silent: true,
    });
  });
}

export type RunAuditRow = { entityId: string; before: Record<string, unknown>; after: Record<string, unknown> };

/** Every audit row of the run on this entity type, keyset-paged on the audit id (db-reads.md). */
export async function readRunAudit(clientId: number, entityType: string, runId: string): Promise<RunAuditRow[]> {
  const out: RunAuditRow[] = [];
  let last = 0;
  for (;;) {
    const page = await db
      .select({ id: auditLog.id, entityId: auditLog.entityId, before: auditLog.before, after: auditLog.after })
      .from(auditLog)
      .where(
        and(
          eq(auditLog.clientId, clientId),
          eq(auditLog.entityType, entityType),
          eq(auditLog.action, "update"),
          like(auditLog.after, runPattern(runId)),
          gt(auditLog.id, last),
        ),
      )
      .orderBy(asc(auditLog.id))
      .limit(PAGE);
    for (const r of page) {
      const after = JSON.parse(r.after!) as Record<string, unknown>;
      if (after.runId !== runId) continue;
      if (r.before === null) throw new CreativeFieldRunError(`audit row ${r.id} of run ${runId} has no before`);
      out.push({ entityId: r.entityId, before: JSON.parse(r.before) as Record<string, unknown>, after });
    }
    if (page.length < PAGE) return out;
    last = page[page.length - 1]!.id;
  }
}

function validate(changes: FieldChange[]) {
  const seen = new Set<number>();
  for (const ch of changes) {
    if (seen.has(ch.id)) throw new CreativeFieldRunError(`creative ${ch.id} is in the batch twice`);
    seen.add(ch.id);
    const keys = Object.keys(ch.set);
    if (keys.length === 0) throw new CreativeFieldRunError(`creative ${ch.id}: nothing to set`);
    for (const k of keys) {
      if (!(RUN_FIELDS as readonly string[]).includes(k)) {
        throw new CreativeFieldRunError(`creative ${ch.id}: ${k} is not one of ${RUN_FIELDS.join(", ")}`);
      }
      const v = ch.set[k as RunField];
      // No headline is NULL, never an empty string (tasks/todo.md, slice 4 data rule).
      if (v !== null && (typeof v !== "string" || v.trim() === "")) {
        throw new CreativeFieldRunError(`creative ${ch.id}: ${k} is empty; write null for no value`);
      }
    }
  }
}

function changedFields(row: Creative, set: FieldValues): FieldValues {
  const out: FieldValues = {};
  for (const f of RUN_FIELDS) {
    if (f in set && set[f] !== row[f]) out[f] = set[f];
  }
  return out;
}

async function loadRows(clientId: number, ids: number[]): Promise<Map<number, Creative>> {
  const out = new Map<number, Creative>();
  for (let i = 0; i < ids.length; i += PAGE) {
    const chunk = ids.slice(i, i + PAGE);
    const rows = await db
      .select()
      .from(creatives)
      .where(and(eq(creatives.clientId, clientId), inArray(creatives.id, chunk)));
    for (const r of rows) out.set(r.id, r);
  }
  return out;
}

/**
 * Write a batch. The whole batch is checked before the first write: an id that
 * is not a live creative of this client (a telekom id looks like this), a
 * repeated id, an empty string or a used run id stops it with nothing written;
 * so do more than 1% of rows edited since the batch was listed. Then the run
 * claims its id (claimRun), and more than 1% of conflicts during the writes
 * stops the rows not yet written.
 */
export async function applyCreativeFields(
  clientId: number,
  changes: FieldChange[],
  opts: { runId: string; dry: boolean },
): Promise<ApplyReport> {
  assertRunId(opts.runId);
  validate(changes);
  if (await runIdUsed(clientId, "creatives", opts.runId)) {
    throw new CreativeFieldRunError(`run id ${opts.runId} is already used`);
  }

  const rows = await loadRows(clientId, changes.map((c) => c.id));
  const foreign = changes.filter((c) => !rows.has(c.id)).map((c) => c.id);
  if (foreign.length > 0) {
    throw new CreativeFieldRunError(`not a creative of this client: ${foreign.join(", ")}`);
  }
  const archived = changes.filter((c) => rows.get(c.id)!.archivedAt !== null).map((c) => c.id);
  if (archived.length > 0) {
    throw new CreativeFieldRunError(`archived: ${archived.join(", ")}`);
  }

  const report: ApplyReport = { written: [], unchanged: [], conflicts: [], stopped: null };
  const pending: FieldChange[] = [];
  for (const ch of changes) {
    const row = rows.get(ch.id)!;
    if (row.version !== ch.version) {
      report.conflicts.push({ id: ch.id, listed: ch.version, now: row.version });
    } else if (Object.keys(changedFields(row, ch.set)).length === 0) {
      report.unchanged.push(ch.id);
    } else {
      pending.push(ch);
    }
  }

  const limit = changes.length * MAX_CONFLICT_RATE;
  const overLimit = () =>
    `${report.conflicts.length} of ${changes.length} rows were edited since the batch was listed (over 1%)`;
  if (report.conflicts.length > limit) return { ...report, stopped: overLimit() };
  if (opts.dry) return { ...report, written: pending.map((c) => c.id) };

  // Committed on its own before the rows: a run that stops halfway keeps its
  // id, and its written rows stay findable for the restore.
  await claimRun(clientId, "creatives", opts.runId, { rows: changes.length });
  for (const ch of pending) {
    const outcome = await db.transaction(async () => {
      const before = await getCreative(clientId, ch.id);
      if (before === null) return { conflict: null };
      if (before.version !== ch.version) return { conflict: before.version };
      const set = changedFields(before, ch.set);
      if (Object.keys(set).length === 0) return "unchanged" as const;
      const result = await updateCreative(clientId, ch.id, ch.version, set);
      if (!result.ok) return { conflict: result.current === null ? null : result.current.version };
      await writeAudit({
        clientId,
        userId: null,
        entityType: "creatives",
        entityId: ch.id,
        action: "update",
        // Full rows, the shape the PATCH route writes: the History drawer saves
        // on the newest entry's `after.version`, and its Restore sends `after`.
        before,
        after: { ...result.row, runId: opts.runId },
        silent: true,
      });
      return "written" as const;
    });
    if (outcome === "written") report.written.push(ch.id);
    else if (outcome === "unchanged") report.unchanged.push(ch.id);
    else {
      report.conflicts.push({ id: ch.id, listed: ch.version, now: outcome.conflict });
      if (report.conflicts.length > limit) return { ...report, stopped: overLimit() };
    }
  }
  return report;
}

type RunEntry = { id: number; before: Record<string, unknown>; after: Record<string, unknown> };

function fieldValue(entry: RunEntry, side: "before" | "after", f: RunField): string | null {
  const v = entry[side][f];
  if (v === null || typeof v === "string") return v;
  throw new CreativeFieldRunError(`audit of creative ${entry.id}: ${side}.${f} is ${JSON.stringify(v)}`);
}

/**
 * Undo a run, field by field. A field still holding what the run wrote goes
 * back to its value before the run; one already back there is left; one that
 * holds anything else was changed by someone since, and is left and listed.
 * The restore is itself a run (its own id, `restoreOf` the run it undoes), so a
 * second restore finds everything back already and changes nothing.
 *
 * Run it only once the run it undoes has finished or stopped: it reads that
 * run's audit rows once, at its start, and does not wait for a writer still
 * going, whose later rows it would not see.
 */
export async function restoreCreativeFieldRun(
  clientId: number,
  runId: string,
  opts: { restoreRunId: string; dry: boolean },
): Promise<RestoreReport> {
  assertRunId(runId);
  assertRunId(opts.restoreRunId);
  if (opts.restoreRunId === runId) throw new CreativeFieldRunError("the restore needs its own run id");
  if (await runIdUsed(clientId, "creatives", opts.restoreRunId)) {
    throw new CreativeFieldRunError(`run id ${opts.restoreRunId} is already used`);
  }

  const entries: RunEntry[] = (await readRunAudit(clientId, "creatives", runId)).map((r) => ({
    id: Number(r.entityId),
    before: r.before,
    after: r.after,
  }));
  const ids = new Set<number>();
  for (const e of entries) {
    if (ids.has(e.id)) throw new CreativeFieldRunError(`run ${runId} wrote creative ${e.id} twice`);
    ids.add(e.id);
  }

  if (!opts.dry) await claimRun(clientId, "creatives", opts.restoreRunId, { restoreOf: runId });
  const report: RestoreReport = { restored: [], already: [], conflicts: [], missing: [] };
  for (const e of entries) {
    const outcome = await db.transaction(async () => {
      const current = await getCreative(clientId, e.id);
      if (current === null) return "missing" as const;
      const set: FieldValues = {};
      const conflicts: RunField[] = [];
      for (const f of RUN_FIELDS) {
        const wrote = fieldValue(e, "after", f);
        const was = fieldValue(e, "before", f);
        if (wrote === was) continue;
        if (current[f] === wrote) set[f] = was;
        else if (current[f] !== was) conflicts.push(f);
      }
      if (Object.keys(set).length === 0 || opts.dry) return { set, conflicts };
      const result = await updateCreative(clientId, e.id, current.version, set);
      if (!result.ok) return { set: {}, conflicts: [...conflicts, ...(Object.keys(set) as RunField[])] };
      await writeAudit({
        clientId,
        userId: null,
        entityType: "creatives",
        entityId: e.id,
        action: "update",
        before: current,
        after: { ...result.row, runId: opts.restoreRunId, restoreOf: runId },
        silent: true,
      });
      return { set, conflicts };
    });
    if (outcome === "missing") {
      report.missing.push(e.id);
      continue;
    }
    for (const f of outcome.conflicts) report.conflicts.push({ id: e.id, field: f });
    if (Object.keys(outcome.set).length > 0) report.restored.push(e.id);
    else if (outcome.conflicts.length === 0) report.already.push(e.id);
  }
  return report;
}
