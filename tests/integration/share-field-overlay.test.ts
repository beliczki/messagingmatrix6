// Slice 5 of the creative headline/keyword plan (tasks/todo.md, 2026-11-30):
// once slice 4 has written headline, visual_keyword and copy_keyword on the
// live creatives, the shares' frozen snapshots get those three fields from the
// live rows, and nothing else: no swap to a newer version, no other field, the
// snapshot's generatedAt kept. The public page is a one-way door, so the way
// back is tested first: the restore writes the snapshot text back byte for
// byte, and only where the snapshot is still what the overlay wrote.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, clients, creatives, shareGalleries, type Creative } from "@/db/schema";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { waitForLockWaiter } from "../helpers/row-lock";

vi.mock("@/lib/audit", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/audit")>();
  return { ...orig, writeAudit: vi.fn(orig.writeAudit) };
});

const { writeAudit } = await import("@/lib/audit");
const realWriteAudit = (await vi.importActual<typeof import("@/lib/audit")>("@/lib/audit")).writeAudit;
const { claimRun } = await import("@/lib/creative-field-run");
const { overlayShareFields, restoreShareOverlayRun } = await import("@/lib/share-field-overlay");

const RUN = "s5-shares";
const RESTORE = "s5-shares-restore";
const HEADLINE = "Akár 15M Ft kölcsön nagyobb terveidhez is.";

let h: TestDb;
let erste: { id: number };
let telekom: { id: number };

beforeEach(async () => {
  h = await createTestDb();
  [erste] = await db.insert(clients).values({ key: "erste", name: "Erste" }).returning();
  [telekom] = await db.insert(clients).values({ key: "telekom", name: "Telekom" }).returning();
});

afterEach(async () => {
  vi.mocked(writeAudit).mockClear().mockImplementation(realWriteAudit);
  await h.cleanup();
});

/** The audit row of this one share fails; every other (the run's claim among them) is written. */
function failAuditOf(shareId: string) {
  vi.mocked(writeAudit).mockImplementation(async (input) => {
    if (input.entityId === shareId) throw new Error("audit down");
    return realWriteAudit(input);
  });
}

/** The audit rows of the written shares, oldest first; the run's claim row is not one of them. */
async function shareAudits() {
  return db.select().from(auditLog).where(eq(auditLog.action, "update")).orderBy(auditLog.id);
}

/** Holds a claim of `runId` in an open transaction until `release` runs. */
async function holdClaim(runId: string) {
  let claimed!: () => void;
  const isClaimed = new Promise<void>((r) => (claimed = r));
  let go!: () => void;
  const released = new Promise<void>((r) => (go = r));
  const done = db.transaction(async () => {
    await claimRun(erste.id, "share_galleries", runId, { holder: true });
    claimed();
    await released;
  });
  await isClaimed;
  return {
    release: async () => {
      go();
      await done;
    },
  };
}

/**
 * A share made before slice 3: its creatives carry no `headline` key, and the
 * old visual_keyword. The live row has since got its three fields (slice 4),
 * and something else too (a comment), which the overlay must not bring in.
 */
async function seedShare(id: string, clientId: number) {
  const [c] = await db
    .insert(creatives)
    .values({
      clientId,
      brand: "ERSTE",
      mcNumber: 332,
      mcVariant: "c",
      fileName: "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png",
      visualKeyword: "BeErste3Q2_personas",
    })
    .returning();
  const frozen = JSON.parse(JSON.stringify(c)) as Record<string, unknown>;
  delete frozen.headline;
  const metadata = JSON.stringify({ generatedAt: "2026-11-20T10:00:00.000Z", messages: [], creatives: [frozen], assets: [] });
  await db.insert(shareGalleries).values({ id, clientId, title: "Kampány", metadata });
  await db
    .update(creatives)
    .set({ headline: HEADLINE, visualKeyword: "kosárlabdás zsákol", copyKeyword: "15M Ft nagyobb terveidhez", comment: "élőben javítva" })
    .where(eq(creatives.id, c!.id));
  return { creative: c as Creative, metadata };
}

async function snapshotText(id: string) {
  const [row] = await db.select().from(shareGalleries).where(eq(shareGalleries.id, id));
  return row!.metadata!;
}

describe("overlayShareFields", () => {
  it("copies the three fields from the live row and changes nothing else in the snapshot", async () => {
    const { metadata } = await seedShare("sh1", erste.id);

    const report = await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });

    expect(report).toEqual({ written: ["sh1"], unchanged: [], missingCreatives: [] });
    const before = JSON.parse(metadata);
    const after = JSON.parse(await snapshotText("sh1"));
    expect(after.creatives[0]).toMatchObject({
      headline: HEADLINE,
      visualKeyword: "kosárlabdás zsákol",
      copyKeyword: "15M Ft nagyobb terveidhez",
      comment: null,
    });
    expect(after.generatedAt).toBe("2026-11-20T10:00:00.000Z");
    for (const s of [before, after]) {
      for (const c of s.creatives) {
        delete c.headline;
        delete c.visualKeyword;
        delete c.copyKeyword;
      }
    }
    expect(after).toEqual(before);

    const audits = await shareAudits();
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ clientId: erste.id, entityType: "share_galleries", entityId: "sh1", action: "update" });
    const claims = await db.select().from(auditLog).where(eq(auditLog.action, "bulk_update"));
    expect(claims).toHaveLength(1);
    expect(claims[0]).toMatchObject({ clientId: erste.id, entityType: "share_galleries", entityId: `run:${RUN}` });
    expect(JSON.parse(audits[0]!.before!)).toEqual({ metadata });
    expect(JSON.parse(audits[0]!.after!)).toMatchObject({ runId: RUN, creativesUpdated: 1 });
  });

  it("writes nothing on a dry run, and a second overlay finds nothing to change", async () => {
    const { metadata } = await seedShare("sh1", erste.id);

    expect(await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: true })).toMatchObject({ written: ["sh1"] });
    expect(await snapshotText("sh1")).toBe(metadata);

    await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });
    expect(await overlayShareFields(erste.id, ["sh1"], { runId: `${RUN}-2`, dry: false })).toEqual({
      written: [],
      unchanged: ["sh1"],
      missingCreatives: [],
    });
  });

  it("stops with nothing written when a share of another client is in the batch", async () => {
    const mine = await seedShare("sh1", erste.id);
    const theirs = await seedShare("sh2", telekom.id);

    await expect(overlayShareFields(erste.id, ["sh1", "sh2"], { runId: RUN, dry: false })).rejects.toThrow("sh2");

    expect(await snapshotText("sh1")).toBe(mine.metadata);
    expect(await snapshotText("sh2")).toBe(theirs.metadata);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("rolls the snapshot and the run's claim back when its audit row fails", async () => {
    const { metadata } = await seedShare("sh1", erste.id);
    failAuditOf("sh1");

    await expect(overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false })).rejects.toThrow("audit down");

    expect(await snapshotText("sh1")).toBe(metadata);
    // One transaction: the claim went with it, so the run can be started again under its id.
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("refuses a run id that another overlay claims at the same time, and writes nothing", async () => {
    const { metadata } = await seedShare("sh1", erste.id);
    const other = await holdClaim(RUN);

    // Not yet committed, so the check before the batch passes; the claim waits on the other one.
    const second = overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });
    try {
      await waitForLockWaiter();
    } finally {
      await other.release();
    }

    await expect(second).rejects.toThrow(/already used/);
    expect(await snapshotText("sh1")).toBe(metadata);
    expect(await shareAudits()).toHaveLength(0);
  });
});

describe("restoreShareOverlayRun", () => {
  it("writes the snapshot text back byte for byte, and a second restore changes nothing", async () => {
    const { metadata } = await seedShare("sh1", erste.id);
    await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });

    const report = await restoreShareOverlayRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false });

    expect(report).toEqual({ restored: ["sh1"], already: [], conflicts: [], missing: [] });
    expect(await snapshotText("sh1")).toBe(metadata);
    const audits = await shareAudits();
    expect(audits).toHaveLength(2);
    expect(JSON.parse(audits[1]!.after!)).toMatchObject({ runId: RESTORE, restoreOf: RUN });

    const again = await restoreShareOverlayRun(erste.id, RUN, { restoreRunId: `${RESTORE}-2`, dry: false });
    expect(again).toEqual({ restored: [], already: ["sh1"], conflicts: [], missing: [] });
  });

  it("leaves a snapshot changed since the overlay and lists it", async () => {
    await seedShare("sh1", erste.id);
    await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });
    // A refresh or an added item after the overlay.
    const changed = JSON.parse(await snapshotText("sh1"));
    changed.generatedAt = "2026-12-01T09:00:00.000Z";
    const changedText = JSON.stringify(changed);
    await db.update(shareGalleries).set({ metadata: changedText }).where(eq(shareGalleries.id, "sh1"));

    const report = await restoreShareOverlayRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false });

    expect(report).toEqual({ restored: [], already: [], conflicts: ["sh1"], missing: [] });
    expect(await snapshotText("sh1")).toBe(changedText);
  });

  it("reads only its own client's audit rows", async () => {
    await seedShare("sh1", erste.id);
    await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });
    const written = await snapshotText("sh1");

    const report = await restoreShareOverlayRun(telekom.id, RUN, { restoreRunId: RESTORE, dry: false });

    expect(report).toEqual({ restored: [], already: [], conflicts: [], missing: [] });
    expect(await snapshotText("sh1")).toBe(written);
  });

  it("writes nothing on a dry run, and rolls back when its audit row fails", async () => {
    await seedShare("sh1", erste.id);
    await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });
    const written = await snapshotText("sh1");

    expect(await restoreShareOverlayRun(erste.id, RUN, { restoreRunId: RESTORE, dry: true })).toMatchObject({ restored: ["sh1"] });
    expect(await snapshotText("sh1")).toBe(written);

    failAuditOf("sh1");
    await expect(restoreShareOverlayRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false })).rejects.toThrow("audit down");
    expect(await snapshotText("sh1")).toBe(written);

    // The failed restore gave its id back with the rollback.
    vi.mocked(writeAudit).mockImplementation(realWriteAudit);
    expect(await restoreShareOverlayRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false })).toMatchObject({ restored: ["sh1"] });
  });

  it("refuses a restore id that another run claims at the same time, and writes nothing", async () => {
    await seedShare("sh1", erste.id);
    await overlayShareFields(erste.id, ["sh1"], { runId: RUN, dry: false });
    const written = await snapshotText("sh1");
    const other = await holdClaim(RESTORE);

    const second = restoreShareOverlayRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false });
    try {
      await waitForLockWaiter();
    } finally {
      await other.release();
    }

    await expect(second).rejects.toThrow(/already used/);
    expect(await snapshotText("sh1")).toBe(written);
    expect(await shareAudits()).toHaveLength(1);
  });
});
