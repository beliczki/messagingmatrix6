// The image-reading inventory (what a model read OFF each creative), written
// into `creatives.image_text` / `image_description` with the date and the model
// that produced it. `scripts/import-image-readings.ts` parses the sheet and
// calls this; the matching and the write live here so they can be tested.
//
// Re-runnable by design: the inventory is filled in rounds, so this skips rows
// whose text is unchanged and only writes what moved.
import { nowUtc, type Creative } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { updateCreative } from "@/lib/entities/creatives";
import { parseCreativeFilename } from "@/lib/parse-creative-filename";

/**
 * One filled row of the inventory sheet. `rel` is the path the export wrote
 * (`<class>/MC<number>_<slug>/<size>__<letter>[_nN].<ext>`); from round 2 on it
 * opens with the creative's own id, and then `id` is all that is needed.
 */
export type ReadingRow = {
  rel: string;
  id?: number;
  mc: number;
  size: string;
  letter: string;
  version: number;
  ext: string;
  text: string;
  desc: string;
};

export type ReadingReport = {
  written: number;
  unchanged: number;
  /** Sheet paths (`rel`) with no creative of this client. */
  missing: string[];
  ambiguous: { rel: string; count: number }[];
  /** Sheet paths whose creative was written since `rows` was read: skipped, a re-run takes them. */
  conflicts: string[];
};

/**
 * Write the readings onto the client's creatives. `rows` is the client's live
 * creatives as the caller read them at the start of the run; every sheet row is
 * matched among them. Each write goes through updateCreative on the version in
 * `rows`, so a row written since is skipped and listed, not overwritten, and a
 * row of another client is never reached whatever `rows` holds.
 */
export async function applyImageReadings(
  clientId: number,
  rows: Creative[],
  sheet: ReadingRow[],
  opts: { model: string; dry: boolean },
): Promise<ReadingReport> {
  const report: ReadingReport = { written: 0, unchanged: 0, missing: [], ambiguous: [], conflicts: [] };

  for (const s of sheet) {
    // The size in the exported name is the DECLARED one, which is what the
    // stored filename carries too — so matching on the filename containing it
    // is stricter than matching on file_dimensions (retina crops differ there).
    const hits = s.id
      ? rows.filter((c) => c.id === s.id)
      : rows.filter(
          (c) =>
            c.mcNumber === s.mc &&
            (c.mcVariant ?? "a").toLowerCase() === s.letter &&
            (c.fileName ?? "").includes(s.size) &&
            parseCreativeFilename(c.fileName ?? "").version === s.version &&
            // The extension is part of the identity: one slot often holds the
            // same picture as .jpg AND .png, and they are two rows.
            (c.fileName ?? "").toLowerCase().endsWith(`.${s.ext}`),
        );
    if (hits.length === 0) {
      report.missing.push(s.rel);
      continue;
    }
    if (hits.length > 1) {
      report.ambiguous.push({ rel: s.rel, count: hits.length });
      continue;
    }
    const c = hits[0]!;
    if ((c.imageText ?? "") === s.text && (c.imageDescription ?? "") === s.desc) {
      report.unchanged += 1;
      continue;
    }
    if (!opts.dry) {
      const result = await updateCreative(clientId, c.id, c.version, {
        imageText: s.text || null,
        imageDescription: s.desc || null,
        // The SQL default fragment, not a JS date: every timestamp in this
        // schema is a UTC `YYYY-MM-DD HH:MM:SS` string written by the DB, and
        // a toISOString() here would sort differently ('T' > ' ').
        imageReadAt: nowUtc,
        imageReadModel: opts.model,
      });
      if (!result.ok) {
        if (result.current === null) report.missing.push(s.rel);
        else report.conflicts.push(s.rel);
        continue;
      }
      await writeAudit({
        clientId,
        userId: null,
        entityType: "creatives",
        entityId: c.id,
        action: "update",
        before: { imageText: c.imageText, imageDescription: c.imageDescription },
        after: { imageText: s.text || null, imageDescription: s.desc || null, imageReadModel: opts.model },
        silent: true,
      });
    }
    report.written += 1;
  }

  return report;
}
