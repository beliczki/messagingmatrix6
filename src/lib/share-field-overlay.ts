// Slice 5 of the creative headline/keyword plan (tasks/todo.md, 2026-11-30): a
// share's snapshot freezes the creatives as they were when it was made, so the
// headline, visual_keyword and copy_keyword that slice 4 writes reach a share's
// filter only through this overlay. It copies those three fields from the live
// row into each snapshot creative and touches nothing else: no swap to a newer
// version (a refresh would do that), no other field, generatedAt kept.
//
// The share page is public, so the way back is part of the overlay: its audit
// row keeps the whole snapshot text before, and the md5 of the text it wrote,
// both computed by Postgres on the stored text. The restore writes the old text
// back only where the snapshot is still exactly what the overlay wrote.
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { creatives, nowUtc, shareGalleries } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import {
  assertRunId,
  claimRun,
  CreativeFieldRunError,
  readRunAudit,
  RUN_FIELDS,
  runIdUsed,
} from "@/lib/creative-field-run";

export type OverlayReport = {
  /** Shares written; on a dry run, would be written. */
  written: string[];
  /** Shares whose snapshot already holds the live values. */
  unchanged: string[];
  /** Snapshot creatives with no live row of this client: left as they are. */
  missingCreatives: { shareId: string; creativeId: number }[];
};

export type ShareRestoreReport = {
  restored: string[];
  /** Already the text from before the run. */
  already: string[];
  /** Changed since the overlay (a refresh, an added item): left as it is. */
  conflicts: string[];
  /** The run wrote the share, and it is no longer a share of this client. */
  missing: string[];
};

const ENTITY = "share_galleries";
const PAGE = 500;

type SnapshotCreative = Record<string, unknown> & { id: number };

const md5Column = sql<string>`md5(${shareGalleries.metadata})`;

async function lockShare(clientId: number, shareId: string, dry: boolean) {
  const query = db
    .select({ metadata: shareGalleries.metadata, md5: md5Column })
    .from(shareGalleries)
    .where(and(eq(shareGalleries.clientId, clientId), eq(shareGalleries.id, shareId)));
  const rows = dry ? await query : await query.for("update");
  return rows[0];
}

/** Writes `text` over the snapshot only if it is still the one read (`md5`); returns the new md5. */
async function casWrite(clientId: number, shareId: string, md5: string, text: string): Promise<string | null> {
  const rows = await db
    .update(shareGalleries)
    .set({ metadata: text, updatedAt: nowUtc })
    .where(and(eq(shareGalleries.clientId, clientId), eq(shareGalleries.id, shareId), sql`${md5Column} = ${md5}`))
    .returning({ md5: md5Column });
  return rows.length === 1 ? rows[0]!.md5 : null;
}

async function liveRows(clientId: number, ids: number[]) {
  const out = new Map<number, Record<string, unknown>>();
  for (let i = 0; i < ids.length; i += PAGE) {
    const rows = await db
      .select()
      .from(creatives)
      .where(and(eq(creatives.clientId, clientId), inArray(creatives.id, ids.slice(i, i + PAGE))));
    for (const r of rows) out.set(r.id, r);
  }
  return out;
}

/** The snapshot with the three fields taken out of every creative: what must not change. */
function withoutRunFields(snapshot: Record<string, unknown>): string {
  const copy = JSON.parse(JSON.stringify(snapshot)) as { creatives?: SnapshotCreative[] };
  for (const c of copy.creatives ?? []) {
    for (const f of RUN_FIELDS) delete c[f];
  }
  return JSON.stringify(copy);
}

/**
 * Overlay the three fields on each listed share, all in one transaction. A
 * share id that is not a share of this client stops the whole batch, with
 * nothing written.
 */
export async function overlayShareFields(
  clientId: number,
  shareIds: string[],
  opts: { runId: string; dry: boolean },
): Promise<OverlayReport> {
  assertRunId(opts.runId);
  if (new Set(shareIds).size !== shareIds.length) throw new CreativeFieldRunError("a share is in the batch twice");
  if (await runIdUsed(clientId, ENTITY, opts.runId)) {
    throw new CreativeFieldRunError(`run id ${opts.runId} is already used`);
  }

  const run = async (): Promise<OverlayReport> => {
    // In the overlay's own transaction: a second run with this id waits here
    // until this one commits, and a rollback gives the id back.
    if (!opts.dry) await claimRun(clientId, ENTITY, opts.runId, { shares: shareIds.length });
    const report: OverlayReport = { written: [], unchanged: [], missingCreatives: [] };
    for (const shareId of shareIds) {
      const share = await lockShare(clientId, shareId, opts.dry);
      if (!share) throw new CreativeFieldRunError(`not a share of this client: ${shareId}`);
      if (share.metadata === null) throw new CreativeFieldRunError(`share ${shareId} has no snapshot`);

      const snapshot = JSON.parse(share.metadata) as Record<string, unknown> & { creatives?: SnapshotCreative[] };
      const frozen = snapshot.creatives ?? [];
      const live = await liveRows(clientId, frozen.map((c) => c.id));
      let updated = 0;
      for (const c of frozen) {
        const row = live.get(c.id);
        if (!row) {
          report.missingCreatives.push({ shareId, creativeId: c.id });
          continue;
        }
        let hit = false;
        for (const f of RUN_FIELDS) {
          // A share made before slice 3 has no `headline` key: absent is the same as null.
          const frozenValue = f in c ? c[f] : null;
          if (frozenValue === row[f]) continue;
          c[f] = row[f];
          hit = true;
        }
        if (hit) updated += 1;
      }
      if (updated === 0) {
        report.unchanged.push(shareId);
        continue;
      }
      if (withoutRunFields(snapshot) !== withoutRunFields(JSON.parse(share.metadata) as Record<string, unknown>)) {
        throw new CreativeFieldRunError(`share ${shareId}: the overlay changed more than ${RUN_FIELDS.join(", ")}`);
      }
      report.written.push(shareId);
      if (opts.dry) continue;

      const md5 = await casWrite(clientId, shareId, share.md5, JSON.stringify(snapshot));
      // Under the row lock nothing else can write the snapshot in between.
      if (md5 === null) throw new CreativeFieldRunError(`share ${shareId} changed under its lock`);
      await writeAudit({
        clientId,
        userId: null,
        entityType: ENTITY,
        entityId: shareId,
        action: "update",
        before: { metadata: share.metadata },
        after: { runId: opts.runId, md5, fields: RUN_FIELDS, creativesUpdated: updated },
        silent: true,
      });
    }
    return report;
  };
  return opts.dry ? run() : db.transaction(run);
}

/**
 * Undo an overlay run, in one transaction. A snapshot still exactly as the run
 * wrote it gets its text from before back; one already holding that text is
 * left; one changed since is left and listed. Its own audit row (own run id,
 * `restoreOf`) makes the restore a run too, so a second one changes nothing.
 * Run it only once the overlay it undoes has committed: it reads that run's
 * audit rows once, at its start.
 */
export async function restoreShareOverlayRun(
  clientId: number,
  runId: string,
  opts: { restoreRunId: string; dry: boolean },
): Promise<ShareRestoreReport> {
  assertRunId(runId);
  assertRunId(opts.restoreRunId);
  if (opts.restoreRunId === runId) throw new CreativeFieldRunError("the restore needs its own run id");
  if (await runIdUsed(clientId, ENTITY, opts.restoreRunId)) {
    throw new CreativeFieldRunError(`run id ${opts.restoreRunId} is already used`);
  }
  const entries = await readRunAudit(clientId, ENTITY, runId);
  if (new Set(entries.map((e) => e.entityId)).size !== entries.length) {
    throw new CreativeFieldRunError(`run ${runId} wrote a share twice`);
  }

  const run = async (): Promise<ShareRestoreReport> => {
    if (!opts.dry) await claimRun(clientId, ENTITY, opts.restoreRunId, { restoreOf: runId });
    const report: ShareRestoreReport = { restored: [], already: [], conflicts: [], missing: [] };
    for (const e of entries) {
      const shareId = e.entityId;
      const wroteMd5 = e.after.md5;
      const beforeText = e.before.metadata;
      if (typeof wroteMd5 !== "string" || typeof beforeText !== "string") {
        throw new CreativeFieldRunError(`audit of share ${shareId} in run ${runId} has no md5 or no snapshot before`);
      }
      const share = await lockShare(clientId, shareId, opts.dry);
      if (!share) {
        report.missing.push(shareId);
        continue;
      }
      if (share.metadata === beforeText) {
        report.already.push(shareId);
        continue;
      }
      if (share.md5 !== wroteMd5) {
        report.conflicts.push(shareId);
        continue;
      }
      report.restored.push(shareId);
      if (opts.dry) continue;

      const md5 = await casWrite(clientId, shareId, share.md5, beforeText);
      if (md5 === null) throw new CreativeFieldRunError(`share ${shareId} changed under its lock`);
      await writeAudit({
        clientId,
        userId: null,
        entityType: ENTITY,
        entityId: shareId,
        action: "update",
        before: { metadata: share.metadata },
        after: { runId: opts.restoreRunId, restoreOf: runId, md5 },
        silent: true,
      });
    }
    return report;
  };
  return opts.dry ? run() : db.transaction(run);
}
