// Load the image-reading inventory (what a model read OFF each creative) into
// `creatives.image_text` / `image_description`, with the date and the model
// that produced it.
//
// Re-runnable by design: the inventory is filled in rounds, so this skips rows
// whose text is unchanged and only writes what moved. That also makes it the
// tool for the next 850 rows, not a one-shot import. The matching and the write
// are in `src/lib/image-readings.ts`.
//
// The sheet's first column is the path the export wrote
// (`<class>/MC<number>_<slug>/<size>__<letter>[_nN].<ext>`), which is how a row
// finds its creative again: MC number + variant + declared size. The original
// filename is not in the sheet, and does not need to be — those three identify
// the row, and the match is verified against the stored filename before a write.
//
//   npx tsx --env-file=.env.local scripts/import-image-readings.ts \
//     "~/ERSTE Addressable AI Agent/problematic creatives/Problematic_creatives_kepleltar.xlsx" \
//     --model "gpt-4o-mini" [--client erste] [--dry]
import xlsx from "node-xlsx";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { clients, creatives } from "@/db/schema";
import { applyImageReadings, type ReadingRow } from "@/lib/image-readings";

function parseArgs() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const get = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  return {
    file,
    model: get("--model") ?? "unknown",
    clientKey: get("--client") ?? "erste",
    dry: args.includes("--dry"),
  };
}

function readSheet(path: string): ReadingRow[] {
  const rows = (xlsx.parse(path)[0]!.data as unknown[][]).slice(1);
  const out: ReadingRow[] = [];
  for (const r of rows) {
    const rel = String(r[0] ?? "");
    const text = String(r[2] ?? "").trim();
    const desc = String(r[3] ?? "").trim();
    if (!text && !desc) continue; // not read yet
    // Round 2 onward the filename opens with the creative's own id — the only
    // token that is unique by construction. When it is there, nothing else has
    // to be inferred.
    const byId = rel.match(/\/id(\d+)__/i);
    if (byId) {
      out.push({
        rel, id: Number(byId[1]), mc: 0, size: "", letter: "", version: 1, ext: "", text, desc,
      });
      continue;
    }
    const m = rel.match(/^[^/]+\/MC(\d+)[^/]*\/(.+?)__([a-z])(?:_n(\d+))?\.([a-z0-9]+)$/i);
    if (!m) {
      console.log(`  ? nem értelmezhető útvonal: ${rel}`);
      continue;
    }
    // The version token matters: one (MC, letter, size) slot can hold several
    // versions, and they are different pictures — matching without it would
    // write one reading onto both.
    out.push({
      rel, mc: Number(m[1]), size: m[2]!, letter: m[3]!.toLowerCase(),
      version: m[4] ? Number(m[4]) : 1, ext: (m[5] ?? "").toLowerCase(), text, desc,
    });
  }
  return out;
}

async function main() {
  const { file, model, clientKey, dry } = parseArgs();
  if (!file) throw new Error("add meg a leltár xlsx útvonalát");

  const [client] = await db.select().from(clients).where(eq(clients.key, clientKey)).limit(1);
  if (!client) throw new Error(`nincs ilyen kliens: ${clientKey}`);

  const sheet = readSheet(file.replace(/^~/, process.env.HOME ?? "~"));
  console.log(`leltár: ${sheet.length} kitöltött sor`);

  const rows = await db
    .select()
    .from(creatives)
    .where(and(eq(creatives.clientId, client.id), isNull(creatives.archivedAt)));

  const { written, unchanged, missing, ambiguous, conflicts } = await applyImageReadings(client.id, rows, sheet, {
    model,
    dry,
  });
  for (const rel of missing) console.log(`  – nincs találat: ${rel}`);
  for (const a of ambiguous) console.log(`  ! több találat (${a.count}): ${a.rel}`);
  for (const rel of conflicts) console.log(`  ≠ közben módosult, kihagyva (újrafuttatás viszi): ${rel}`);

  console.log(
    `${dry ? "[SZÁRAZ] " : ""}írva: ${written}, változatlan: ${unchanged}` +
      `${missing.length ? `, nincs találat: ${missing.length}` : ""}` +
      `${ambiguous.length ? `, többértelmű: ${ambiguous.length}` : ""}` +
      `${conflicts.length ? `, közben módosult: ${conflicts.length}` : ""}`,
  );
  process.exit(0);
}

main();
