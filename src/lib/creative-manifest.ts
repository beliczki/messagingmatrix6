// The creative manifest: what a Codex delivery says about its own files.
//
// When Codex produces a delivery it also writes a `manifest.json` (form and
// instruction: `creative-manifest.md` next to this file). Each group holds one
// MC + variant whose files share the same text: the text on the picture, its
// description, its headline if it has one, the key phrase of the copy and the
// keyword of the visual. This fills the
// matching creatives from it, so the matrix does not have to read the pictures
// afterwards.
//
// The rules (tasks/todo.md, 2026-11-23, "Kreatív-manifest", Robi's decisions):
// - A file is matched by its exact `file_name` among the client's ACTIVE
//   creatives. No match, several matches, or a creative that carries another
//   MC or variant than the group are reported and never written.
// - Only empty fields are filled, all seven of them. A filled `image_text` or
//   `visual_keyword` stays as it is. On old rows `visual_keyword` is still a
//   file-name slice (REBUILD_SPEC §6.4); those are being replaced by what the
//   picture shows (tasks/todo.md, 2026-11-30, "Kreatív dialógus").
// - `image_read_model = codex-manifest` marks the text as given by whoever made
//   the picture, not read off it.
// - Every write is one audit row (before: the empty values), inside one
//   transaction for the whole run, so a failed run leaves nothing behind.
// - Every write goes through updateCreative: it raises the version, so a dialog
//   holding the version from before the fill gets a 409 (tasks/todo.md,
//   2026-11-30, slice 3).
//
// Stage 1 calls this from `scripts/import-creative-manifest.ts`; the upload
// (stage 2) is meant to call the same function.
import { z } from "zod";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { db as appDb } from "@/db";
import { clients, creatives, nowUtc } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { updateCreative, type CreativeInput, type CreativeReadingInput } from "@/lib/entities/creatives";

export const MANIFEST_READ_MODEL = "codex-manifest";

const nonBlank = z.string().trim().min(1);

// One phrase on one line, Hungarian, written as on the creative (Robi,
// 2026-11-30, replacing the 2026-11-23 "3–6 lowercase keywords"):
// `visual_keyword` is what the picture shows ("kosárlabdás zsákol"),
// `copy_keyword` the key phrase of the copy ("15M Ft nagyobb terveidhez"), not
// the whole headline. A comma, a product name or an abbreviation inside the
// phrase stays. Only the outer spaces are trimmed; a blank or multi-line value
// is refused, not repaired — the manifest is a contract.
const keyword = z
  .string()
  .trim()
  .min(1, "üres kulcsszó")
  .refine((v) => !/[\r\n]/.test(v), { message: "a kulcsszó egy kifejezés, egy sorban" });

// The headline as it stands on the creative, its lines joined with spaces. A
// creative without one leaves the key out, and its column stays NULL.
const headline = z
  .string()
  .trim()
  .min(1, "üres headline")
  .refine((v) => !/[\r\n]/.test(v), { message: "a headline egy sorban, sortörés nélkül" });

const groupSchema = z.strictObject({
  mc: z.number().int().positive(),
  variant: z.string().regex(/^[a-z]$/, "a variáns egy kisbetű (a, b, c …)"),
  image_text: nonBlank,
  image_description: nonBlank,
  headline: headline.optional(),
  copy_keyword: keyword,
  visual_keyword: keyword,
  files: z.array(nonBlank).min(1),
});

export const creativeManifestSchema = z
  .strictObject({
    version: z.literal(1),
    client: nonBlank,
    source: z.literal("codex"),
    groups: z.array(groupSchema).min(1),
  })
  .superRefine((m, ctx) => {
    // One file, one set of values: a file in two groups would leave the result
    // to the order of the groups.
    const seen = new Set<string>();
    for (const g of m.groups) {
      for (const f of g.files) {
        if (seen.has(f)) ctx.addIssue({ code: "custom", message: `a fájl több csoportban is szerepel: ${f}` });
        seen.add(f);
      }
    }
  });

export type CreativeManifest = z.infer<typeof creativeManifestSchema>;

// The column names, in the order the report lists them. The provenance pair is
// written with the reading (image_text / image_description), never on its own.
type ContentField = "image_text" | "image_description" | "headline" | "copy_keyword" | "visual_keyword";
export type ManifestField = ContentField | "image_read_at" | "image_read_model";

const CONTENT_FIELDS = [
  ["image_text", "imageText"],
  ["image_description", "imageDescription"],
  ["headline", "headline"],
  ["copy_keyword", "copyKeyword"],
  ["visual_keyword", "visualKeyword"],
] as const satisfies readonly (readonly [ContentField, keyof typeof creatives.$inferSelect])[];

type Where = { file: string; mc: number; variant: string };
export type ManifestFileResult =
  | (Where & { status: "fill"; creativeId: number; fill: ManifestField[]; kept: ContentField[] })
  | (Where & { status: "nothing_to_fill"; creativeId: number; kept: ContentField[] })
  | (Where & { status: "not_found" })
  | (Where & { status: "ambiguous"; creativeIds: number[] })
  | (Where & { status: "mc_mismatch"; creativeId: number; found: { mc: number | null; variant: string } });

export type ManifestReport = {
  dry: boolean;
  /** One entry per file, in manifest order. In a dry run `fill` is what would be written. */
  results: ManifestFileResult[];
  /** The creatives written in this run: the rollback list. Empty in a dry run. */
  writtenIds: number[];
};

const isEmpty = (v: string | null) => v === null || v.trim() === "";

/**
 * Fill the client's creatives from a manifest. `input` is the parsed JSON as it
 * came; it is validated here, so no caller can skip the contract. Throws before
 * any write on a malformed manifest or one written for another client.
 */
export async function applyCreativeManifest(
  db: typeof appDb,
  clientId: number,
  input: unknown,
  opts: { dry: boolean },
): Promise<ManifestReport> {
  const manifest = creativeManifestSchema.parse(input);

  const [client] = await db.select({ key: clients.key }).from(clients).where(eq(clients.id, clientId)).limit(1);
  if (!client) throw new Error(`nincs ilyen kliens: ${clientId}`);
  if (client.key !== manifest.client) {
    throw new Error(`a manifest a(z) "${manifest.client}" kliensé, nem a(z) "${client.key}" kliensé`);
  }

  // `db` is the app's handle: inside `db.transaction` it routes every query —
  // these, updateCreative's and the audit insert in writeAudit — through the
  // one transaction.
  const run = async (): Promise<ManifestReport> => {
    const files = manifest.groups.flatMap((g) => g.files);
    // Bounded by the manifest, not by the table. FOR UPDATE on a live run: a
    // value someone types between this read and the write must not be taken
    // for empty.
    const query = db
      .select()
      .from(creatives)
      .where(and(eq(creatives.clientId, clientId), isNull(creatives.archivedAt), inArray(creatives.fileName, files)))
      .orderBy(creatives.id);
    const rows = opts.dry ? await query : await query.for("update");

    const byName = new Map<string, (typeof rows)[number][]>();
    for (const r of rows) {
      const list = byName.get(r.fileName!);
      if (list) list.push(r);
      else byName.set(r.fileName!, [r]);
    }

    const results: ManifestFileResult[] = [];
    const writtenIds: number[] = [];

    for (const g of manifest.groups) {
      for (const file of g.files) {
        const where: Where = { file, mc: g.mc, variant: g.variant };
        const hits = byName.get(file);
        if (!hits) {
          results.push({ ...where, status: "not_found" });
          continue;
        }
        if (hits.length > 1) {
          results.push({ ...where, status: "ambiguous", creativeIds: hits.map((h) => h.id) });
          continue;
        }
        const c = hits[0]!;
        // A creative with no variant is variant a, as everywhere else.
        const variant = (c.mcVariant ?? "a").toLowerCase();
        if (c.mcNumber !== g.mc || variant !== g.variant) {
          results.push({ ...where, status: "mc_mismatch", creativeId: c.id, found: { mc: c.mcNumber, variant } });
          continue;
        }

        const fill: ManifestField[] = [];
        const kept: ContentField[] = [];
        const set: CreativeInput & CreativeReadingInput = {};
        const before: Record<string, string | null> = {};
        for (const [name, key] of CONTENT_FIELDS) {
          const value = g[name];
          if (value === undefined) continue;
          if (isEmpty(c[key])) {
            fill.push(name);
            set[key] = value;
            before[key] = c[key];
          } else {
            kept.push(name);
          }
        }
        // Provenance belongs to the reading. Written only where empty too: a
        // creative whose text was read (kepleltar-v1) and whose description
        // comes from here keeps the reader's label; the audit row says which
        // field came from the manifest.
        if (fill.includes("image_text") || fill.includes("image_description")) {
          if (isEmpty(c.imageReadAt)) {
            fill.push("image_read_at");
            set.imageReadAt = nowUtc;
            before.imageReadAt = c.imageReadAt;
          }
          if (isEmpty(c.imageReadModel)) {
            fill.push("image_read_model");
            set.imageReadModel = MANIFEST_READ_MODEL;
            before.imageReadModel = c.imageReadModel;
          }
        }

        if (fill.length === 0) {
          results.push({ ...where, status: "nothing_to_fill", creativeId: c.id, kept });
          continue;
        }
        results.push({ ...where, status: "fill", creativeId: c.id, fill, kept });
        if (opts.dry) continue;

        // The row is locked (FOR UPDATE above) for the whole run, so its
        // version cannot have moved since the read: a refusal is a broken
        // invariant, and throwing rolls the whole run back.
        const result = await updateCreative(clientId, c.id, c.version, set);
        if (!result.ok) throw new Error(`a(z) ${c.id} kreatív a beolvasás óta változott`);
        const written = result.row;
        const after: Record<string, string | null> = {};
        for (const key of Object.keys(before)) after[key] = written[key as keyof typeof written] as string | null;
        await writeAudit({
          clientId,
          userId: null,
          entityType: "creatives",
          entityId: c.id,
          action: "update",
          before,
          after,
          silent: true,
        });
        writtenIds.push(c.id);
      }
    }

    return { dry: opts.dry, results, writtenIds };
  };

  return opts.dry ? run() : db.transaction(() => run());
}
