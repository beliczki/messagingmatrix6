// The image-reading import (scripts/import-image-readings.ts) reads the
// client's creatives once, then writes the readings row by row. Each write is a
// creative write like any other (tasks/todo.md, 2026-11-30, slice 3, CA): it
// raises the version, is refused on a row that changed since the read, and
// never reaches another client's row.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, clients, creatives } from "@/db/schema";
import { applyImageReadings, type ReadingRow } from "@/lib/image-readings";
import { updateCreative } from "@/lib/entities/creatives";
import { createTestDb, type TestDb } from "../helpers/test-db";

const FILE = "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png";
const TEXT = "ERSTE\nAkár 15M Ft kölcsön nagyobb terveidhez is.";
const DESC = "Kosárlabdás zsákol egy szabadtéri pályán.";
const MODEL = "gpt-4o-mini";

let h: TestDb;
let erste: { id: number };
let telekom: { id: number };

beforeEach(async () => {
  h = await createTestDb();
  [erste] = await db.insert(clients).values({ key: "erste", name: "Erste" }).returning();
  [telekom] = await db.insert(clients).values({ key: "telekom", name: "Telekom" }).returning();
});

afterEach(async () => {
  await h.cleanup();
});

async function seed(clientId: number) {
  const [row] = await db
    .insert(creatives)
    .values({ clientId, mcNumber: 332, mcVariant: "c", fileName: FILE })
    .returning();
  return row!;
}

async function reload(id: number) {
  const [row] = await db.select().from(creatives).where(eq(creatives.id, id));
  return row!;
}

/** A round-2 sheet row: the path opens with the creative's own id. */
function sheetRow(id: number): ReadingRow {
  return {
    rel: `kepleltar/MC332_15M/id${id}__1080x1080__c_n4.png`,
    id,
    mc: 0,
    size: "",
    letter: "",
    version: 1,
    ext: "",
    text: TEXT,
    desc: DESC,
  };
}

describe("applyImageReadings", () => {
  it("writes the reading and raises the version, so a save on the version before is refused", async () => {
    const c = await seed(erste.id);

    const report = await applyImageReadings(erste.id, [c], [sheetRow(c.id)], { model: MODEL, dry: false });

    expect(report).toMatchObject({ written: 1, unchanged: 0, missing: [], conflicts: [] });
    const after = await reload(c.id);
    expect(after).toMatchObject({ imageText: TEXT, imageDescription: DESC, imageReadModel: MODEL });
    expect(after.version).toBe(c.version + 1);
    expect((await updateCreative(erste.id, c.id, c.version, { comment: "régi" })).ok).toBe(false);
    expect(await db.select().from(auditLog)).toHaveLength(1);
  });

  it("skips a creative written since the read, keeps that write, and lists the row", async () => {
    const c = await seed(erste.id);
    const rows = [c];
    // Someone else writes between the run's read and its write.
    await updateCreative(erste.id, c.id, c.version, { imageText: "kézzel javítva" });

    const report = await applyImageReadings(erste.id, rows, [sheetRow(c.id)], { model: MODEL, dry: false });

    expect(report).toMatchObject({ written: 0, conflicts: [sheetRow(c.id).rel] });
    const after = await reload(c.id);
    expect(after.imageText).toBe("kézzel javítva");
    expect(after.imageReadModel).toBeNull();
    expect(after.version).toBe(c.version + 1);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("never writes another client's creative, even when the rows it was handed hold one", async () => {
    // The script reads only the client's rows; this checks the write does not
    // rely on that read for the tenant scope.
    const foreign = await seed(telekom.id);

    const report = await applyImageReadings(erste.id, [foreign], [sheetRow(foreign.id)], {
      model: MODEL,
      dry: false,
    });

    expect(report).toMatchObject({ written: 0, missing: [sheetRow(foreign.id).rel] });
    const after = await reload(foreign.id);
    expect(after.imageText).toBeNull();
    expect(after.version).toBe(foreign.version);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });
});
