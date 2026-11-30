// The old source sheet's "Visual_description" column went into copy_keyword.
// Since 2026-11-30 copy_keyword is the key phrase of the copy (Robi, D5), and a
// description of the picture is not one, so that mapping is gone (tasks/todo.md,
// 2026-11-30, slice 3, CA). A column named for the copy keyword still fills it.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { db } from "@/db";
import { clients, creatives } from "@/db/schema";
import { emptyCounts, importCreatives } from "@/lib/import-xlsx";
import { createTestDb, type TestDb } from "../helpers/test-db";

const FILE = "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png";

let h: TestDb;
let erste: { id: number };

beforeEach(async () => {
  h = await createTestDb();
  [erste] = await db.insert(clients).values({ key: "erste", name: "Erste" }).returning();
});

afterEach(async () => {
  await h.cleanup();
});

async function run(headers: string[], row: string[]) {
  const errors: string[] = [];
  await importCreatives(db, [headers, row], erste.id, emptyCounts(), emptyCounts(), errors);
  expect(errors).toEqual([]);
  return db.select().from(creatives);
}

describe("importCreatives", () => {
  it("does not take the Visual_description column for the copy keyword", async () => {
    const rows = await run(
      ["Brand", "Visual_keyword", "Visual_description", "File_name"],
      ["ERSTE", "kosárlabdás zsákol", "Kosárlabdás zsákol egy szabadtéri pályán.", FILE],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.visualKeyword).toBe("kosárlabdás zsákol");
    expect(rows[0]!.copyKeyword).toBeNull();
  });

  it("fills the copy keyword from a Copy_keyword column", async () => {
    const rows = await run(["Brand", "Copy_keyword", "File_name"], ["ERSTE", "15M Ft nagyobb terveidhez", FILE]);
    expect(rows[0]!.copyKeyword).toBe("15M Ft nagyobb terveidhez");
  });
});
