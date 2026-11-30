// Write, or undo, a run over the three text fields of creatives: headline,
// visual_keyword, copy_keyword (tasks/todo.md, 2026-11-30, slice 4). The work is
// in `src/lib/creative-field-run.ts`; this only reads the arguments and prints
// the report. A dry run unless --live is given.
//
//   npx tsx --env-file=.env.local scripts/creative-fields.ts apply \
//     --client erste --run s4-batch1 --file batch1.json [--live]
//   npx tsx --env-file=.env.local scripts/creative-fields.ts restore \
//     --client erste --run s4-batch1 --as s4-batch1-undo [--live]
//
// The batch file is a JSON array of { "id": 123, "version": 4, "set": {
// "headline": "…", "visualKeyword": "…", "copyKeyword": "…" } }, where version
// is the one the batch was listed at; a field left out is not written, null
// clears it.
import fs from "node:fs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { clients } from "@/db/schema";
import {
  applyCreativeFields,
  restoreCreativeFieldRun,
  type FieldChange,
} from "@/lib/creative-field-run";

function arg(args: string[], flag: string): string {
  const i = args.indexOf(flag);
  const v = i >= 0 ? args[i + 1] : undefined;
  if (v === undefined || v.startsWith("--")) throw new Error(`${flag} is required`);
  return v;
}

function readBatch(path: string): FieldChange[] {
  const data: unknown = JSON.parse(fs.readFileSync(path, "utf8"));
  if (!Array.isArray(data)) throw new Error(`${path}: not a JSON array`);
  return data.map((x: unknown, i) => {
    const o = x as { id?: unknown; version?: unknown; set?: unknown };
    if (!Number.isInteger(o.id) || !Number.isInteger(o.version) || typeof o.set !== "object" || o.set === null) {
      throw new Error(`${path}[${i}]: needs an integer id, an integer version and a set object`);
    }
    return { id: o.id as number, version: o.version as number, set: o.set as FieldChange["set"] };
  });
}

/** 0: done; 2: done only in part (a batch stopped, or a restore left rows), so a caller cannot take it as complete. */
async function main(): Promise<number> {
  const [command, ...args] = process.argv.slice(2);
  const live = args.includes("--live");
  const clientKey = arg(args, "--client");
  const runId = arg(args, "--run");
  const [client] = await db.select().from(clients).where(eq(clients.key, clientKey)).limit(1);
  if (!client) throw new Error(`no client ${clientKey}`);
  const started = Date.now();

  if (command === "apply") {
    const batch = readBatch(arg(args, "--file"));
    const r = await applyCreativeFields(client.id, batch, { runId, dry: !live });
    console.log(`${live ? "written" : "[dry run] would write"}: ${r.written.length} of ${batch.length}`);
    console.log(`unchanged: ${r.unchanged.length}`);
    console.log(`edited since listed, skipped: ${r.conflicts.length}`);
    for (const c of r.conflicts) console.log(`  ≠ ${c.id} listed v${c.listed}, now ${c.now === null ? "gone" : `v${c.now}`}`);
    console.log(`${Date.now() - started} ms`);
    if (r.stopped) {
      console.log(`STOPPED: ${r.stopped}`);
      return 2;
    }
    return 0;
  } else if (command === "restore") {
    const r = await restoreCreativeFieldRun(client.id, runId, { restoreRunId: arg(args, "--as"), dry: !live });
    console.log(`${live ? "restored" : "[dry run] would restore"}: ${r.restored.length}`);
    console.log(`already back: ${r.already.length}`);
    console.log(`changed since the run, left: ${r.conflicts.length}`);
    for (const c of r.conflicts) console.log(`  ≠ ${c.id} ${c.field}`);
    console.log(`no longer a creative of ${clientKey}: ${r.missing.length}${r.missing.length ? ` (${r.missing.join(", ")})` : ""}`);
    console.log(`${Date.now() - started} ms`);
    return r.conflicts.length > 0 || r.missing.length > 0 ? 2 : 0;
  } else {
    throw new Error("usage: creative-fields.ts apply|restore --client <key> --run <id> …");
  }
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
