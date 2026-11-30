// Build docs/mc-export.xlsx — two sheets.
//
// "MC export": one row per DCO messaging card (MC number + variant) currently in
// a serving status (ACTIVE or INACTIVE), with its product, the PMMIDs it was
// trafficked under, the ACTIVE/INACTIVE split and a signed link to every
// generated preview PNG.
//
// "Creative export": one row per live agentic creative FILE, with its signed
// link and whatever has been read off the picture so far (image_text /
// image_description). One row per file rather than per MC, because a single
// MC+variant+size holds several different pictures in 27% of cases — the
// creative id is the only token that is unique by construction.
//
// One card lives on many audiences (the same creative copied across placements),
// so the 2000-odd message rows collapse into a couple of hundred cards. Product,
// topic and template are constant within a card — the export asserts that rather
// than assuming it.
//
// Both sheets carry matrix_status: what messages.status says, which is not
// necessarily what the ad server is running.
//
// Read-only and rerunnable: after `npm run gen:previews` reshoots the previews
// the row ids stay put but `?v=` (message_previews.updated_at) changes, so just
// run this again and every link points at the fresh image.
//
//   npm run export:mc
//
// MC_EXPORT_ORIGIN overrides the host the links are built against (default: the
// live Erste deploy). The links are SIGNED /publicshortcut URLs — the export is
// read by people and agents outside the app, and /api/previews/[id] went behind
// the session on 2026-09-24.
import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

import fs from "node:fs";
import path from "node:path";
import xlsx from "node-xlsx";
import { and, eq, gt, inArray, isNull } from "drizzle-orm";
import { db } from "../src/db";
import {
  audiences,
  channels,
  creatives,
  messagePreviews,
  messages,
  topics,
} from "../src/db/schema";
import { getActiveClient } from "../src/lib/active-client";
import { ensureSecret, signTokenWith } from "../src/lib/public-shortcut";
import { exportBannerVersion } from "../src/lib/mc-export-columns";

// The two statuses that mean "this card is in a feed" — same set the export
// panel serves from (FeedExportPanel.tsx SERVING_STATUSES).
const SERVING_STATUSES = ["ACTIVE", "INACTIVE"];
const ORIGIN = (
  process.env.MC_EXPORT_ORIGIN ?? "https://erste.messagingmatrix.ai"
).replace(/\/+$/, "");
const PAGE_SIZE = 500; // message rows per page (row-cap rule)
const OUT = path.resolve(process.cwd(), "docs/mc-export.xlsx");

type Row = {
  id: number;
  number: number;
  variant: string;
  topic: string;
  template: string | null;
  name: string | null;
  pmmid: string | null;
  status: string;
  audienceProduct: string | null;
  topicProduct: string | null;
};

type Card = {
  number: number;
  variant: string;
  product: string;
  topic: string;
  template: string | null;
  name: string | null;
  rows: Row[];
};

// Every non-archived DCO message in a serving status. DCO is the axis test from
// entities/messages.ts `sameAxisAs`: a card is Agentic exactly when its audience
// key resolves to a CHANNEL row (ch_*). Audiences and topics are left-joined for
// the product only — a key that resolves to neither still counts as DCO, so an
// inner join would silently drop it.
async function fetchDcoRows(clientId: number): Promise<Row[]> {
  const out: Row[] = [];
  let lastId = 0;
  for (;;) {
    const page = await db
      .select({
        id: messages.id,
        number: messages.number,
        variant: messages.variant,
        topic: messages.topic,
        template: messages.template,
        name: messages.name,
        pmmid: messages.pmmid,
        status: messages.status,
        audienceProduct: audiences.product,
        topicProduct: topics.product,
      })
      .from(messages)
      .leftJoin(
        channels,
        and(
          eq(channels.clientId, messages.clientId),
          eq(channels.key, messages.audience),
        ),
      )
      .leftJoin(
        audiences,
        and(
          eq(audiences.clientId, messages.clientId),
          eq(audiences.key, messages.audience),
        ),
      )
      .leftJoin(
        topics,
        and(
          eq(topics.clientId, messages.clientId),
          eq(topics.key, messages.topic),
        ),
      )
      .where(
        and(
          eq(messages.clientId, clientId),
          isNull(messages.archivedAt),
          inArray(messages.status, SERVING_STATUSES),
          isNull(channels.id),
          gt(messages.id, lastId),
        ),
      )
      .orderBy(messages.id)
      .limit(PAGE_SIZE);
    out.push(...page);
    if (page.length < PAGE_SIZE) break;
    lastId = page[page.length - 1].id;
  }
  return out;
}

// {messageId: {size: url}} for the given messages, in id pages so the IN list
// stays bounded.
async function fetchPreviews(
  clientId: number,
  messageIds: number[],
): Promise<Map<number, Map<string, { url: string; updatedAt: string }>>> {
  const byMessage = new Map<
    number,
    Map<string, { url: string; updatedAt: string }>
  >();
  const secret = await ensureSecret();
  for (let i = 0; i < messageIds.length; i += PAGE_SIZE) {
    const chunk = messageIds.slice(i, i + PAGE_SIZE);
    const rows = await db
      .select({
        messageId: messagePreviews.messageId,
        size: messagePreviews.size,
        updatedAt: messagePreviews.updatedAt,
      })
      .from(messagePreviews)
      .where(
        and(
          eq(messagePreviews.clientId, clientId),
          inArray(messagePreviews.messageId, chunk),
        ),
      );
    for (const p of rows) {
      const sizes = byMessage.get(p.messageId) ?? new Map();
      // Same URL shape as list_mc: the signed message token, the size in the
      // path, updated_at as the cache-buster so a reshoot is not served from a
      // stale cache.
      sizes.set(p.size, {
        url: `${ORIGIN}/publicshortcut/${signTokenWith(secret, "m", p.messageId)}/${encodeURIComponent(p.size)}?v=${encodeURIComponent(p.updatedAt)}`,
        updatedAt: p.updatedAt,
      });
      byMessage.set(p.messageId, sizes);
    }
  }
  return byMessage;
}

// "300x250" → sortable [width, height]; keeps the preview columns in a stable,
// human order instead of alphabetical ("1080x1080" before "300x250").
type CreativeRow = {
  id: number;
  mcNumber: number | null;
  mcVariant: string | null;
  brand: string | null;
  product: string | null;
  type: string | null;
  visualKeyword: string | null;
  copyKeyword: string | null;
  bannerVersion: string | null;
  fileName: string | null;
  fileFormat: string | null;
  fileDimensions: string | null;
  fileSize: string | null;
  driveFolderName: string | null;
  imageText: string | null;
  imageDescription: string | null;
  imageReadAt: string | null;
  imageReadModel: string | null;
  updatedAt: string;
};

// Every live creative, keyset-paged: the table is past 3300 rows and a plain
// select would be silently truncated at the client's 1000-row cap.
async function fetchCreativeRows(clientId: number): Promise<CreativeRow[]> {
  const out: CreativeRow[] = [];
  let lastId = 0;
  for (;;) {
    const page = await db
      .select({
        id: creatives.id,
        mcNumber: creatives.mcNumber,
        mcVariant: creatives.mcVariant,
        brand: creatives.brand,
        product: creatives.product,
        type: creatives.type,
        visualKeyword: creatives.visualKeyword,
        copyKeyword: creatives.copyKeyword,
        bannerVersion: creatives.bannerVersion,
        fileName: creatives.fileName,
        fileFormat: creatives.fileFormat,
        fileDimensions: creatives.fileDimensions,
        fileSize: creatives.fileSize,
        driveFolderName: creatives.driveFolderName,
        imageText: creatives.imageText,
        imageDescription: creatives.imageDescription,
        imageReadAt: creatives.imageReadAt,
        imageReadModel: creatives.imageReadModel,
        updatedAt: creatives.updatedAt,
      })
      .from(creatives)
      .where(
        and(
          eq(creatives.clientId, clientId),
          isNull(creatives.archivedAt),
          gt(creatives.id, lastId),
        ),
      )
      .orderBy(creatives.id)
      .limit(PAGE_SIZE);
    if (page.length === 0) break;
    out.push(...page);
    lastId = page[page.length - 1]!.id;
    if (page.length < PAGE_SIZE) break;
  }
  return out;
}

// A card's placements need not agree, so the label can read "ACTIVE+INACTIVE".
function joinStatuses(statuses: Iterable<string>): string {
  return [...new Set(statuses)].sort().join("+");
}

// The status of the card each creative is filed under, keyed `number|variant`.
// Numbering is axis-scoped (entities/messages.ts `sameAxisAs`): the same number
// can also name a DCO card in another topic, and that namesake must not lend a
// file its status. So only Agentic rows count, plus a draft when no Agentic row
// exists, because a draft sits on no axis and can own a number by itself.
async function fetchCreativeStatuses(
  clientId: number,
): Promise<Map<string, string>> {
  const agentic = new Map<string, string[]>();
  const drafts = new Map<string, string[]>();
  let lastId = 0;
  for (;;) {
    const page = await db
      .select({
        id: messages.id,
        number: messages.number,
        variant: messages.variant,
        status: messages.status,
        audience: messages.audience,
        channelId: channels.id,
      })
      .from(messages)
      .leftJoin(
        channels,
        and(
          eq(channels.clientId, messages.clientId),
          eq(channels.key, messages.audience),
        ),
      )
      .where(
        and(
          eq(messages.clientId, clientId),
          isNull(messages.archivedAt),
          gt(messages.id, lastId),
        ),
      )
      .orderBy(messages.id)
      .limit(PAGE_SIZE);
    if (page.length === 0) break;
    for (const m of page) {
      const bucket =
        m.channelId !== null ? agentic : m.audience === null ? drafts : null;
      if (!bucket) continue;
      const key = `${m.number}|${m.variant}`;
      bucket.set(key, [...(bucket.get(key) ?? []), m.status]);
    }
    lastId = page[page.length - 1]!.id;
    if (page.length < PAGE_SIZE) break;
  }
  const out = new Map<string, string>();
  for (const [key, statuses] of drafts) out.set(key, joinStatuses(statuses));
  for (const [key, statuses] of agentic) out.set(key, joinStatuses(statuses));
  return out;
}

function sizeOrder(size: string): [number, number] {
  const [w, h] = size.split("x").map((n) => Number(n));
  return [Number.isFinite(w) ? w : 0, Number.isFinite(h) ? h : 0];
}

function groupIntoCards(rows: Row[]): Card[] {
  const byCard = new Map<string, Card>();
  for (const r of rows) {
    const key = `${r.number}|${r.variant}`;
    let card = byCard.get(key);
    if (!card) {
      card = {
        number: r.number,
        variant: r.variant,
        product: r.audienceProduct ?? r.topicProduct ?? "",
        topic: r.topic,
        template: r.template,
        name: r.name,
        rows: [],
      };
      byCard.set(key, card);
    }
    card.rows.push(r);
    // Product / topic / template are card-level facts in the data model, not
    // row-level ones. If that ever stops holding the collapsed row would be a
    // quiet lie, so say so instead of picking the first row's value in silence.
    const drift = [
      ["product", card.product, r.audienceProduct ?? r.topicProduct ?? ""],
      ["topic", card.topic, r.topic],
      ["template", card.template ?? "", r.template ?? ""],
    ].filter(([, was, now]) => was !== now);
    for (const [field, was, now] of drift) {
      console.warn(
        `MC${r.number}${r.variant}: ${field} differs across placements (${was} vs ${now}) — reporting the first`,
      );
    }
  }
  for (const card of byCard.values()) {
    // Cheapest-possible ordering guarantee: the representative preview and the
    // PMMID list both read off this order.
    card.rows.sort((a, b) => a.id - b.id);
  }
  return [...byCard.values()].sort(
    (a, b) => a.number - b.number || a.variant.localeCompare(b.variant),
  );
}

async function main() {
  const client = await getActiveClient();
  const rows = await fetchDcoRows(client.id);
  if (rows.length === 0) throw new Error("no serving DCO messages found");

  const previews = await fetchPreviews(
    client.id,
    rows.map((r) => r.id),
  );
  const sizes = [
    ...new Set([...previews.values()].flatMap((m) => [...m.keys()])),
  ].sort((a, b) => {
    const [aw, ah] = sizeOrder(a);
    const [bw, bh] = sizeOrder(b);
    return aw - bw || ah - bh;
  });

  const cards = groupIntoCards(rows);
  const header = [
    "product",
    "mc",
    "mc_number",
    "variant",
    "topic",
    "name",
    "template",
    "matrix_status",
    "active",
    "inactive",
    "pmmid_count",
    "pmmids",
    ...sizes.map((s) => `preview_${s}`),
    "preview_updated",
  ];

  let cardsWithoutPreview = 0;
  const data = cards.map((card) => {
    const active = card.rows.filter((r) => r.status === "ACTIVE").length;
    const pmmids = card.rows.map((r) => r.pmmid ?? "").filter(Boolean);
    // One creative, many placements: any row's preview shows the same banner, so
    // the lowest-id row that has the size is the representative.
    const links = sizes.map((size) => {
      for (const r of card.rows) {
        const hit = previews.get(r.id)?.get(size);
        if (hit) return hit;
      }
      return null;
    });
    if (links.every((l) => l === null)) cardsWithoutPreview += 1;
    const newest = links
      .map((l) => l?.updatedAt)
      .filter((u): u is string => Boolean(u))
      .sort()
      .pop();
    return [
      card.product,
      `MC${card.number}${card.variant}`,
      card.number,
      card.variant,
      card.topic,
      card.name ?? "",
      card.template ?? "",
      joinStatuses(card.rows.map((r) => r.status)),
      active,
      card.rows.length - active,
      pmmids.length,
      pmmids.join("\n"),
      ...links.map((l) => l?.url ?? ""),
      newest ?? "",
    ];
  });

  // Sheet 2 — the agentic creatives, one row per FILE.
  const secret = await ensureSecret();
  const creativeRows = await fetchCreativeRows(client.id);
  const creativeStatuses = await fetchCreativeStatuses(client.id);
  const creativeHeader = [
    "creative_id",
    "mc",
    "mc_number",
    "variant",
    "matrix_status",
    "product",
    "brand",
    "type",
    "visual_keyword",
    "copy_keyword",
    "banner_version",
    "file_name",
    "format",
    "dimensions",
    "file_size",
    "drive_folder",
    "link",
    "image_text",
    "image_description",
    "image_read_at",
    "image_read_model",
    "updated_at",
  ];
  const creativeData = creativeRows.map((c) => [
    c.id,
    c.mcNumber === null ? "" : `MC${c.mcNumber}${c.mcVariant ?? ""}`,
    c.mcNumber ?? "",
    c.mcVariant ?? "",
    creativeStatuses.get(`${c.mcNumber}|${c.mcVariant ?? "a"}`) ?? "",
    c.product ?? "",
    c.brand ?? "",
    c.type ?? "",
    c.visualKeyword ?? "",
    c.copyKeyword ?? "",
    exportBannerVersion(c),
    c.fileName ?? "",
    c.fileFormat ?? "",
    c.fileDimensions ?? "",
    c.fileSize ?? "",
    c.driveFolderName ?? "",
    `${ORIGIN}/publicshortcut/${signTokenWith(secret, "c", c.id)}`,
    c.imageText ?? "",
    c.imageDescription ?? "",
    c.imageReadAt ?? "",
    c.imageReadModel ?? "",
    c.updatedAt,
  ]);
  const unread = creativeRows.filter((c) => !c.imageDescription).length;

  const buf = xlsx.build([
    { name: "MC export", data: [header, ...data], options: {} },
    {
      name: "Creative export",
      data: [creativeHeader, ...creativeData],
      options: {},
    },
  ]);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, buf);
  console.log(
    `wrote ${OUT} — ${cards.length} MC (${rows.length} message rows), ` +
      `sizes: ${sizes.join(", ")}, ${cardsWithoutPreview} MC without any preview`,
  );
  console.log(
    `  Creative export: ${creativeRows.length} live creatives, ${unread} without an image reading`,
  );
  console.log(`preview links point at ${ORIGIN}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
