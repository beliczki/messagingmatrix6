// Slice 4 of the creative headline/keyword plan (tasks/todo.md, 2026-11-30)
// writes headline, visual_keyword and copy_keyword on the live Erste creatives,
// a one-way door. Before it runs, its restore has to exist and be tested: these
// tests are that proof. A run writes through updateCreative (version lock,
// client scope) with an audit row that carries the run id; the restore puts
// back, field by field, only what the run wrote and nobody has touched since.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, clients, creatives, type Creative } from "@/db/schema";
import { updateCreative } from "@/lib/entities/creatives";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { waitForLockWaiter } from "../helpers/row-lock";

vi.mock("@/lib/audit", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/audit")>();
  return { ...orig, writeAudit: vi.fn(orig.writeAudit) };
});

const { writeAudit } = await import("@/lib/audit");
const realWriteAudit = (await vi.importActual<typeof import("@/lib/audit")>("@/lib/audit")).writeAudit;
const { applyCreativeFields, claimRun, restoreCreativeFieldRun } = await import("@/lib/creative-field-run");

const RUN = "s4-batch1";
const RESTORE = "s4-batch1-restore";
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

/** The audit row of this one entity fails; every other (the run's claim among them) is written. */
function failAuditOf(entityId: number) {
  vi.mocked(writeAudit).mockImplementation(async (input) => {
    if (String(input.entityId) === String(entityId)) throw new Error("audit down");
    return realWriteAudit(input);
  });
}

/** The audit rows of the written rows, oldest first; the run's claim row is not one of them. */
async function rowAudits() {
  return db.select().from(auditLog).where(eq(auditLog.action, "update")).orderBy(auditLog.id);
}

/** Holds a claim of `runId` in an open transaction until `release` runs. */
async function holdClaim(clientId: number, entityType: string, runId: string) {
  let claimed!: () => void;
  const isClaimed = new Promise<void>((r) => (claimed = r));
  let go!: () => void;
  const released = new Promise<void>((r) => (go = r));
  const done = db.transaction(async () => {
    await claimRun(clientId, entityType, runId, { holder: true });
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

/** A creative as the live Erste rows look before slice 4: a file-name slice in visual_keyword. */
async function seed(clientId: number, n = 1): Promise<Creative[]> {
  return db
    .insert(creatives)
    .values(
      Array.from({ length: n }, (_, i) => ({
        clientId,
        brand: "ERSTE",
        mcNumber: 332,
        mcVariant: "c",
        fileName: `ERSTE_SZK_MC332_c_15M_n4_${300 + i}x250.png`,
        visualKeyword: "BeErste3Q2_personas",
        imageText: "ERSTE\nAkár 15M Ft kölcsön nagyobb terveidhez is.",
      })),
    )
    .returning();
}

async function reload(id: number) {
  const [row] = await db.select().from(creatives).where(eq(creatives.id, id));
  return row!;
}

function change(c: Creative) {
  return {
    id: c.id,
    version: c.version,
    set: { headline: HEADLINE, visualKeyword: "kosárlabdás zsákol", copyKeyword: "15M Ft nagyobb terveidhez" },
  };
}

describe("applyCreativeFields", () => {
  it("writes the three fields, raises the version and audits the full row with the run id", async () => {
    const [c] = await seed(erste.id);

    const report = await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });

    expect(report).toEqual({ written: [c!.id], unchanged: [], conflicts: [], stopped: null });
    const after = await reload(c!.id);
    expect(after).toMatchObject({
      headline: HEADLINE,
      visualKeyword: "kosárlabdás zsákol",
      copyKeyword: "15M Ft nagyobb terveidhez",
      version: c!.version + 1,
    });
    // A dialog that read the row before the run cannot save over it.
    expect((await updateCreative(erste.id, c!.id, c!.version, { headline: "régi" })).ok).toBe(false);

    const audits = await rowAudits();
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ clientId: erste.id, entityType: "creatives", entityId: String(c!.id), action: "update" });
    // The run's id is claimed by one row of its own, which the restore does not read as a write.
    const claims = await db.select().from(auditLog).where(eq(auditLog.action, "bulk_update"));
    expect(claims).toHaveLength(1);
    expect(claims[0]).toMatchObject({ clientId: erste.id, entityType: "creatives", entityId: `run:${RUN}` });
    expect(JSON.parse(claims[0]!.after!)).toEqual({ rows: 1, runId: RUN });
    const before = JSON.parse(audits[0]!.before!);
    const auditAfter = JSON.parse(audits[0]!.after!);
    expect(before).toMatchObject({ visualKeyword: "BeErste3Q2_personas", headline: null, version: c!.version });
    // The run id is its own key, not mixed into a field value; the version is
    // there for the History drawer, which saves on the newest entry's version.
    expect(auditAfter).toMatchObject({ runId: RUN, headline: HEADLINE, version: c!.version + 1 });
  });

  it("changes no other column of the row", async () => {
    const [c] = await seed(erste.id);

    await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });

    const after = await reload(c!.id);
    const { headline: _h, visualKeyword: _v, copyKeyword: _c, version: _ver, updatedAt: _u, ...rest } = after;
    const { headline: _h0, visualKeyword: _v0, copyKeyword: _c0, version: _ver0, updatedAt: _u0, ...rest0 } = c!;
    expect(rest).toEqual(rest0);
  });

  it("writes nothing on a dry run", async () => {
    const [c] = await seed(erste.id);

    const report = await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: true });

    expect(report.written).toEqual([c!.id]);
    expect(await reload(c!.id)).toEqual(c);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("counts a row whose fields already hold the values as unchanged and does not write it", async () => {
    const [c] = await seed(erste.id);

    const report = await applyCreativeFields(
      erste.id,
      [{ id: c!.id, version: c!.version, set: { visualKeyword: "BeErste3Q2_personas" } }],
      { runId: RUN, dry: false },
    );

    expect(report).toEqual({ written: [], unchanged: [c!.id], conflicts: [], stopped: null });
    expect((await reload(c!.id)).version).toBe(c!.version);
  });

  it("stops before any write when a creative of another client is in the batch", async () => {
    const [mine] = await seed(erste.id);
    const [theirs] = await seed(telekom.id);

    await expect(
      applyCreativeFields(erste.id, [change(mine!), change(theirs!)], { runId: RUN, dry: false }),
    ).rejects.toThrow(String(theirs!.id));

    expect(await reload(mine!.id)).toEqual(mine);
    expect(await reload(theirs!.id)).toEqual(theirs);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("refuses an archived row, a repeated id, an empty string and a run id already used", async () => {
    const [a, b] = await seed(erste.id, 2);
    await db.update(creatives).set({ archivedAt: "2026-11-30 10:00:00" }).where(eq(creatives.id, b!.id));
    const archived = await reload(b!.id);

    await expect(applyCreativeFields(erste.id, [change(archived)], { runId: RUN, dry: false })).rejects.toThrow(/archived/);
    await expect(applyCreativeFields(erste.id, [change(a!), change(a!)], { runId: RUN, dry: false })).rejects.toThrow(/twice/);
    await expect(
      applyCreativeFields(erste.id, [{ id: a!.id, version: a!.version, set: { headline: "" } }], { runId: RUN, dry: false }),
    ).rejects.toThrow(/empty/);

    await applyCreativeFields(erste.id, [change(a!)], { runId: RUN, dry: false });
    await expect(applyCreativeFields(erste.id, [change(b!)], { runId: RUN, dry: false })).rejects.toThrow(/already used/);
  });

  it("skips and lists a row edited since the batch was listed, when that stays within 1%", async () => {
    const rows = await seed(erste.id, 101);
    const edited = rows[0]!;
    await updateCreative(erste.id, edited.id, edited.version, { headline: "kézzel írt" });

    const report = await applyCreativeFields(erste.id, rows.map(change), { runId: RUN, dry: false });

    expect(report.conflicts).toEqual([{ id: edited.id, listed: edited.version, now: edited.version + 1 }]);
    expect(report.written).toHaveLength(100);
    expect(report.stopped).toBeNull();
    expect((await reload(edited.id)).headline).toBe("kézzel írt");
  });

  it("stops without writing when more than 1% of the batch was edited since it was listed", async () => {
    const rows = await seed(erste.id, 101);
    for (const r of rows.slice(0, 2)) await updateCreative(erste.id, r.id, r.version, { headline: "kézzel írt" });

    const report = await applyCreativeFields(erste.id, rows.map(change), { runId: RUN, dry: false });

    expect(report.written).toEqual([]);
    expect(report.conflicts).toHaveLength(2);
    expect(report.stopped).toMatch(/1%/);
    expect((await reload(rows[2]!.id)).version).toBe(rows[2]!.version);
  });

  it("rolls the creative write back when its audit row fails", async () => {
    const [c] = await seed(erste.id);
    failAuditOf(c!.id);

    await expect(applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false })).rejects.toThrow("audit down");

    expect(await reload(c!.id)).toEqual(c);
    expect(await rowAudits()).toHaveLength(0);
    // The claim committed before the row and stays: the id is used, even though nothing was written.
    await expect(applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false })).rejects.toThrow(/already used/);
  });

  it("stops at the second conflict that arises during the writes, keeps the rows written, and the restore undoes them", async () => {
    const rows = await seed(erste.id, 101);
    // Someone edits rows 50 and 60 while the run is at row 0: the listing was
    // fresh, so the check before the first write finds no conflict.
    let edited = false;
    vi.mocked(writeAudit).mockImplementation(async (input) => {
      await realWriteAudit(input);
      if (edited || input.action !== "update" || String(input.entityId) !== String(rows[0]!.id)) return;
      edited = true;
      for (const r of [rows[50]!, rows[60]!]) await updateCreative(erste.id, r.id, r.version, { headline: "kézzel írt" });
    });

    const report = await applyCreativeFields(erste.id, rows.map(change), { runId: RUN, dry: false });

    const writtenIds = [...rows.slice(0, 50), ...rows.slice(51, 60)].map((r) => r.id);
    expect(report.written).toEqual(writtenIds);
    expect(report.conflicts).toEqual([
      { id: rows[50]!.id, listed: rows[50]!.version, now: rows[50]!.version + 1 },
      { id: rows[60]!.id, listed: rows[60]!.version, now: rows[60]!.version + 1 },
    ]);
    expect(report.stopped).toMatch(/1%/);
    // The rows after the stop are untouched.
    for (const r of rows.slice(61)) expect(await reload(r.id)).toEqual(r);
    expect((await rowAudits()).map((a) => Number(a.entityId))).toEqual(writtenIds);

    const restore = await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false });

    expect(restore).toEqual({ restored: writtenIds, already: [], conflicts: [], missing: [] });
    for (const r of [...rows.slice(0, 50), ...rows.slice(51, 60)]) {
      expect(await reload(r.id)).toMatchObject({ headline: null, visualKeyword: "BeErste3Q2_personas", copyKeyword: null });
    }
    for (const r of [rows[50]!, rows[60]!]) expect((await reload(r.id)).headline).toBe("kézzel írt");
  });

  it("resumes a run that broke off under a new id: the written rows come out unchanged, not as conflicts, and both restores give the rows back (CA, 2026-12-01)", async () => {
    const rows = await seed(erste.id, 10);
    // The run breaks off at row 5, as a dropped connection would: rows 0–4 are
    // committed, row 5 rolled back, rows 6–9 not reached.
    failAuditOf(rows[5]!.id);
    await expect(applyCreativeFields(erste.id, rows.map(change), { runId: RUN, dry: false })).rejects.toThrow("audit down");
    vi.mocked(writeAudit).mockImplementation(realWriteAudit);
    const done = rows.slice(0, 5).map((r) => r.id);
    const rest = rows.slice(5).map((r) => r.id);

    // The resume is listed again from the live rows, under an id of its own.
    const listed = await Promise.all(rows.map((r) => reload(r.id)));
    const dry = await applyCreativeFields(erste.id, listed.map(change), { runId: `${RUN}-r2`, dry: true });
    expect(dry).toEqual({ written: rest, unchanged: done, conflicts: [], stopped: null });

    const resumed = await applyCreativeFields(erste.id, listed.map(change), { runId: `${RUN}-r2`, dry: false });
    expect(resumed).toEqual({ written: rest, unchanged: done, conflicts: [], stopped: null });
    for (const r of rows) expect((await reload(r.id)).headline).toBe(HEADLINE);

    // Newest run first; each restore puts back only the rows its own run wrote.
    expect(await restoreCreativeFieldRun(erste.id, `${RUN}-r2`, { restoreRunId: `${RUN}-r2-undo`, dry: false })).toEqual({
      restored: rest,
      already: [],
      conflicts: [],
      missing: [],
    });
    expect(await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false })).toEqual({
      restored: done,
      already: [],
      conflicts: [],
      missing: [],
    });
    for (const r of rows) {
      expect(await reload(r.id)).toMatchObject({ headline: null, visualKeyword: "BeErste3Q2_personas", copyKeyword: null });
    }
  });

  it("refuses a run id that another run claims at the same time, and writes nothing", async () => {
    const [c] = await seed(erste.id);
    const other = await holdClaim(erste.id, "creatives", RUN);

    // Not yet committed, so the check before the batch passes; the claim waits on the other one.
    const second = applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });
    try {
      await waitForLockWaiter();
    } finally {
      await other.release();
    }

    await expect(second).rejects.toThrow(/already used/);
    expect(await reload(c!.id)).toEqual(c);
    expect(await rowAudits()).toHaveLength(0);
  });

  it("does not take a runId key nested inside another audit row for a claim", async () => {
    const [c] = await seed(erste.id);
    await db.insert(auditLog).values({
      clientId: erste.id,
      userId: null,
      entityType: "creatives",
      entityId: String(c!.id),
      action: "update",
      before: null,
      after: JSON.stringify({ nested: { runId: RUN } }),
    });

    expect((await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false })).written).toEqual([c!.id]);
    expect(await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false })).toEqual({
      restored: [c!.id],
      already: [],
      conflicts: [],
      missing: [],
    });
  });
});

describe("restoreCreativeFieldRun", () => {
  it("puts the run's fields back, writes its own audit, and a second restore changes nothing", async () => {
    const [c] = await seed(erste.id);
    await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });

    const report = await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false });

    expect(report).toEqual({ restored: [c!.id], already: [], conflicts: [], missing: [] });
    const after = await reload(c!.id);
    expect(after).toMatchObject({ headline: null, visualKeyword: "BeErste3Q2_personas", copyKeyword: null, version: c!.version + 2 });
    const audits = await rowAudits();
    expect(audits).toHaveLength(2);
    expect(JSON.parse(audits[1]!.after!)).toMatchObject({ runId: RESTORE, restoreOf: RUN, visualKeyword: "BeErste3Q2_personas" });

    const again = await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: `${RESTORE}-2`, dry: false });
    expect(again).toEqual({ restored: [], already: [c!.id], conflicts: [], missing: [] });
    expect((await reload(c!.id)).version).toBe(c!.version + 2);
  });

  it("leaves a field edited since the run and lists it, and restores the others", async () => {
    const [c, d] = await seed(erste.id, 2);
    await applyCreativeFields(erste.id, [change(c!), change(d!)], { runId: RUN, dry: false });
    const written = await reload(c!.id);
    await updateCreative(erste.id, c!.id, written.version, { headline: "kézzel javítva" });

    const report = await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false });

    expect(report.conflicts).toEqual([{ id: c!.id, field: "headline" }]);
    expect(report.restored.sort()).toEqual([c!.id, d!.id].sort());
    expect(await reload(c!.id)).toMatchObject({ headline: "kézzel javítva", visualKeyword: "BeErste3Q2_personas", copyKeyword: null });
    expect(await reload(d!.id)).toMatchObject({ headline: null, visualKeyword: "BeErste3Q2_personas", copyKeyword: null });
  });

  it("writes nothing on a dry run", async () => {
    const [c] = await seed(erste.id);
    await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });
    const written = await reload(c!.id);

    const report = await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: true });

    expect(report.restored).toEqual([c!.id]);
    expect(await reload(c!.id)).toEqual(written);
  });

  it("reads only its own client's audit rows", async () => {
    const [c] = await seed(erste.id);
    await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });
    const written = await reload(c!.id);

    const report = await restoreCreativeFieldRun(telekom.id, RUN, { restoreRunId: RESTORE, dry: false });

    expect(report).toEqual({ restored: [], already: [], conflicts: [], missing: [] });
    expect(await reload(c!.id)).toEqual(written);
  });

  it("rolls the restore write back when its audit row fails", async () => {
    const [c] = await seed(erste.id);
    await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });
    const written = await reload(c!.id);
    failAuditOf(c!.id);

    await expect(restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false })).rejects.toThrow("audit down");

    expect(await reload(c!.id)).toEqual(written);
    expect(await rowAudits()).toHaveLength(1);
  });

  it("reads a run's audit rows past the 500-row page", async () => {
    const rows = await seed(erste.id, 505);
    await applyCreativeFields(erste.id, rows.map(change), { runId: RUN, dry: false });

    const report = await restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: true });

    expect(report.restored).toHaveLength(505);
    expect(report.restored).toEqual(rows.map((r) => r.id));
  });

  it("refuses a restore id that another run claims at the same time", async () => {
    const [c] = await seed(erste.id);
    await applyCreativeFields(erste.id, [change(c!)], { runId: RUN, dry: false });
    const written = await reload(c!.id);
    const other = await holdClaim(erste.id, "creatives", RESTORE);

    const second = restoreCreativeFieldRun(erste.id, RUN, { restoreRunId: RESTORE, dry: false });
    try {
      await waitForLockWaiter();
    } finally {
      await other.release();
    }

    await expect(second).rejects.toThrow(/already used/);
    expect(await reload(c!.id)).toEqual(written);
  });
});
