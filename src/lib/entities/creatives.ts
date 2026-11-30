import { and, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { creatives, nowUtc, uploadedFiles, type Creative } from "@/db/schema";
import { parseDriveFolderId } from "@/lib/drive-link";
import { parseCreativeFilename } from "@/lib/parse-creative-filename";
import { versionLadder } from "@/lib/group-creative-versions";
import { mediaKindFromFilename } from "@/lib/parse-filename";

export class CreativeError extends Error {}

const WRITABLE_FIELDS = [
  "brand",
  "product",
  "type",
  "visualKeyword",
  "copyKeyword",
  "headline",
  "template",
  "bannerVersion",
  "mcNumber",
  "mcVariant",
  "fileId",
  "fileName",
  "fileFormat",
  "fileSize",
  "fileDimensions",
  "comment",
] as const;
type WritableField = (typeof WRITABLE_FIELDS)[number];

// driveFolderId is writable but never taken raw: it is derived from the link
// the user pastes (driveFolderUrl), so a malformed link is a 400 instead of a
// stored string nothing can resolve. driveFileId/driveFolderName/driveCheckedAt
// are machine-owned — only the resolver writes them.
export type CreativeInput = Partial<Pick<Creative, WritableField>> & {
  driveFolderId?: string | null;
};

// What a reading of the picture writes: the creative manifest and the
// image-reading import. Machine-owned, so never in WRITABLE_FIELDS and never
// taken from a request; but it goes through updateCreative like every other
// creative write, for the version lock and the tenant scope (tasks/todo.md,
// 2026-11-30, slice 3). `imageReadAt` is the DB's own UTC string (nowUtc).
export type CreativeReadingInput = {
  imageText?: string | null;
  imageDescription?: string | null;
  imageReadAt?: typeof nowUtc;
  imageReadModel?: string | null;
};

export function pickWritable(input: unknown): CreativeInput {
  if (typeof input !== "object" || input === null) return {};
  const src = input as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of WRITABLE_FIELDS) {
    if (f in src) out[f] = src[f];
  }
  if ("driveFolderUrl" in src) {
    const raw = typeof src.driveFolderUrl === "string" ? src.driveFolderUrl.trim() : "";
    if (raw === "") {
      out.driveFolderId = null;
    } else {
      const id = parseDriveFolderId(raw);
      if (!id) throw new CreativeError("not a Google Drive folder link");
      out.driveFolderId = id;
    }
  }
  return out as CreativeInput;
}

export async function listCreatives(
  clientId: number,
  opts: { includeArchived?: boolean } = {},
): Promise<Creative[]> {
  const where = opts.includeArchived
    ? eq(creatives.clientId, clientId)
    : and(eq(creatives.clientId, clientId), isNull(creatives.archivedAt));
  return db.select().from(creatives).where(where).orderBy(creatives.id);
}

// All live creatives back-linked to one matrix cell (mcNumber + mcVariant).
// Powers the Agentic static-MC preview's size switcher: same creative name,
// many sizes — each a separate creatives row sharing the (mcNumber, mcVariant).
export async function listCreativesByMc(
  clientId: number,
  mcNumber: number,
  mcVariant: string,
): Promise<Creative[]> {
  return db
    .select()
    .from(creatives)
    .where(
      and(
        eq(creatives.clientId, clientId),
        eq(creatives.mcNumber, mcNumber),
        eq(creatives.mcVariant, mcVariant),
        isNull(creatives.archivedAt),
      ),
    )
    .orderBy(creatives.id);
}

/** One delivered file, as a draft card and the Promote tab need to show it. */
export type McCreativeItem = {
  id: number;
  fileId: string | null;
  fileName: string | null;
  dimensions: string | null;
  isVideo: boolean;
};

/** What the Creative Library holds for one MC. */
export type McCreativeMatch = {
  total: number;
  videoCount: number;
  /**
   * The 300x250 file, and ONLY that one. A card's cover is a 300x250 slot, and
   * dropping a 1080x1080 into it says "here is the creative" while showing a
   * crop of a different format. No match ⇒ the card says so instead.
   */
  cover: McCreativeItem | null;
  items: McCreativeItem[];
};

/** The size a cover has to be to stand in for the card's own render. */
export const COVER_SIZE = "300x250";

/**
 * What the Creative Library holds for a set of MCs, in ONE query.
 *
 * The drafts wall asks this for every card it shows, so a per-card lookup
 * (listCreativesByMc in a loop) would be one request per tile. The pair-OR
 * shape is `attachTopics`' (dashboard-creatives.ts), and it rides the
 * `creatives_client_mc_idx` index on (clientId, mcNumber, mcVariant).
 *
 * Unbounded reads have to answer the 1000-row truncation question: this one is
 * bounded by its INPUT — tens of open drafts, each matching a handful of
 * delivered files — so there is nothing to paginate. It must never be called
 * with an unbounded pair list.
 */
export async function listCreativeMatchesForMcs(
  clientId: number,
  pairs: ReadonlyArray<{ number: number; variant: string }>,
): Promise<Map<string, McCreativeMatch>> {
  const out = new Map<string, McCreativeMatch>();
  if (pairs.length === 0) return out;

  const rows = await db
    .select({
      id: creatives.id,
      number: creatives.mcNumber,
      variant: creatives.mcVariant,
      fileId: creatives.fileId,
      fileName: creatives.fileName,
      fileDimensions: creatives.fileDimensions,
      mimeType: uploadedFiles.mimeType,
    })
    .from(creatives)
    .leftJoin(uploadedFiles, eq(creatives.fileId, uploadedFiles.id))
    .where(
      and(
        eq(creatives.clientId, clientId),
        isNull(creatives.archivedAt),
        or(
          ...pairs.map((p) =>
            and(
              eq(creatives.mcNumber, p.number),
              eq(creatives.mcVariant, p.variant),
            ),
          ),
        ),
      ),
    )
    .orderBy(creatives.id);

  for (const r of rows) {
    if (r.number === null) continue;
    const key = `${r.number}|${r.variant ?? ""}`;
    const match =
      out.get(key) ??
      ({ total: 0, videoCount: 0, cover: null, items: [] } as McCreativeMatch);

    // The FILENAME's declared size wins over the measured one — the same
    // fallback ensureAgenticMc uses. This is what makes a video visible at
    // all: sharp only measures images, so a video's fileDimensions is always
    // null while its name carries the size it was cut to.
    const dimensions = r.fileName
      ? (parseCreativeFilename(r.fileName).declaredDimensions ??
        r.fileDimensions)
      : r.fileDimensions;
    // A creative linked only to Drive has no uploaded file to read a mime type
    // off, so the name answers instead.
    const isVideo = r.mimeType
      ? r.mimeType.startsWith("video/")
      : r.fileName
        ? mediaKindFromFilename(r.fileName) === "video"
        : false;

    const item: McCreativeItem = {
      id: r.id,
      fileId: r.fileId,
      fileName: r.fileName,
      dimensions,
      isVideo,
    };
    match.items.push(item);
    match.total += 1;
    if (isVideo) match.videoCount += 1;
    out.set(key, match);
  }

  // The cover is the NEWEST version in the slot, not the first file that
  // happened to land in it. Taking `creatives.id` order alone meant a delivered
  // n2 sat in the library while every draft still showed the n1 it replaced.
  // `versionLadder` decides the family from the first cover-size file, so an MC
  // with two different 300x250 concepts keeps showing the same one.
  for (const match of out.values()) {
    const ladder = versionLadder(
      match.items.filter((i) => i.dimensions === COVER_SIZE),
    );
    match.cover = ladder.at(-1) ?? null;
  }
  return out;
}

export async function getCreative(
  clientId: number,
  id: number,
): Promise<Creative | null> {
  const rows = await db
    .select()
    .from(creatives)
    .where(and(eq(creatives.clientId, clientId), eq(creatives.id, id)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createCreative(
  clientId: number,
  input: CreativeInput,
): Promise<Creative> {
  const [row] = await db
    .insert(creatives)
    .values({ ...input, clientId })
    .returning();
  return row;
}

export async function updateCreative(
  clientId: number,
  id: number,
  expectedVersion: number,
  input: CreativeInput & CreativeReadingInput,
): Promise<
  { ok: true; row: Creative } | { ok: false; current: Creative | null }
> {
  const current = await getCreative(clientId, id);
  if (!current) return { ok: false, current: null };
  if (current.version !== expectedVersion) return { ok: false, current };
  // A different (or cleared) folder invalidates everything the resolver
  // derived from the old one — the stored file link would otherwise keep
  // pointing into a folder this creative no longer claims to live in.
  const folderMoved =
    input.driveFolderId !== undefined &&
    input.driveFolderId !== current.driveFolderId;
  // The If-Match is re-checked at the write: a save that committed since the
  // read above would otherwise be overwritten in silence, and promoteCreative
  // relies on this to refuse a second link to another MC.
  const [updated] = await db
    .update(creatives)
    .set({
      ...input,
      ...(folderMoved
        ? { driveFileId: null, driveFolderName: null, driveCheckedAt: null }
        : {}),
      version: sql`${creatives.version} + 1`,
      updatedAt: nowUtc,
    })
    .where(
      and(
        eq(creatives.clientId, clientId),
        eq(creatives.id, id),
        eq(creatives.version, expectedVersion),
      ),
    )
    .returning();
  if (!updated) {
    return { ok: false, current: await getCreative(clientId, id) };
  }
  return { ok: true, row: updated };
}

export async function archiveCreative(
  clientId: number,
  id: number,
  expectedVersion: number,
): Promise<
  { ok: true; row: Creative } | { ok: false; current: Creative | null }
> {
  const current = await getCreative(clientId, id);
  if (!current) return { ok: false, current: null };
  if (current.version !== expectedVersion) return { ok: false, current };
  const [updated] = await db
    .update(creatives)
    .set({
      archivedAt: nowUtc,
      version: sql`${creatives.version} + 1`,
      updatedAt: nowUtc,
    })
    .where(and(eq(creatives.clientId, clientId), eq(creatives.id, id)))
    .returning();
  return { ok: true, row: updated };
}

export async function restoreCreative(
  clientId: number,
  id: number,
  expectedVersion: number,
): Promise<
  { ok: true; row: Creative } | { ok: false; current: Creative | null }
> {
  const current = await getCreative(clientId, id);
  if (!current) return { ok: false, current: null };
  if (current.version !== expectedVersion) return { ok: false, current };
  const [updated] = await db
    .update(creatives)
    .set({
      archivedAt: null,
      version: sql`${creatives.version} + 1`,
      updatedAt: nowUtc,
    })
    .where(and(eq(creatives.clientId, clientId), eq(creatives.id, id)))
    .returning();
  return { ok: true, row: updated };
}
