// Overlay the three text fields of the live creatives (headline,
// visual_keyword, copy_keyword) on share snapshots, or undo such a run
// (tasks/todo.md, 2026-11-30, slice 5). The work is in
// `src/lib/share-field-overlay.ts`; this only reads the arguments and prints the
// report. A dry run unless --live is given. Viewing a share counts a view, so
// check the result through the database, not by opening the page.
//
//   npx tsx --env-file=.env.local scripts/share-field-overlay.ts apply \
//     --client erste --run s5-shares --shares id1,id2,id3 [--live]
//   npx tsx --env-file=.env.local scripts/share-field-overlay.ts restore \
//     --client erste --run s5-shares --as s5-shares-undo [--live]
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { clients } from "@/db/schema";
import { overlayShareFields, restoreShareOverlayRun } from "@/lib/share-field-overlay";

function arg(args: string[], flag: string): string {
  const i = args.indexOf(flag);
  const v = i >= 0 ? args[i + 1] : undefined;
  if (v === undefined || v.startsWith("--")) throw new Error(`${flag} is required`);
  return v;
}

/** 0: done; 2: a restore left shares (changed since, or gone), so a caller cannot take it as complete. */
async function main(): Promise<number> {
  const [command, ...args] = process.argv.slice(2);
  const live = args.includes("--live");
  const clientKey = arg(args, "--client");
  const runId = arg(args, "--run");
  const [client] = await db.select().from(clients).where(eq(clients.key, clientKey)).limit(1);
  if (!client) throw new Error(`no client ${clientKey}`);
  const started = Date.now();

  if (command === "apply") {
    const shareIds = arg(args, "--shares").split(",").map((s) => s.trim()).filter((s) => s !== "");
    const r = await overlayShareFields(client.id, shareIds, { runId, dry: !live });
    console.log(`${live ? "written" : "[dry run] would write"}: ${r.written.length} of ${shareIds.length} (${r.written.join(", ")})`);
    console.log(`unchanged: ${r.unchanged.length}`);
    console.log(`snapshot creatives with no live row, left: ${r.missingCreatives.length}`);
    for (const m of r.missingCreatives) console.log(`  ? ${m.shareId} creative ${m.creativeId}`);
    console.log(`${Date.now() - started} ms`);
    return 0;
  } else if (command === "restore") {
    const r = await restoreShareOverlayRun(client.id, runId, { restoreRunId: arg(args, "--as"), dry: !live });
    console.log(`${live ? "restored" : "[dry run] would restore"}: ${r.restored.length} (${r.restored.join(", ")})`);
    console.log(`already back: ${r.already.length}`);
    console.log(`changed since the run, left: ${r.conflicts.length}${r.conflicts.length ? ` (${r.conflicts.join(", ")})` : ""}`);
    console.log(`no longer a share of ${clientKey}: ${r.missing.length}${r.missing.length ? ` (${r.missing.join(", ")})` : ""}`);
    console.log(`${Date.now() - started} ms`);
    return r.conflicts.length > 0 || r.missing.length > 0 ? 2 : 0;
  } else {
    throw new Error("usage: share-field-overlay.ts apply|restore --client <key> --run <id> …");
  }
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
