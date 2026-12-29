"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/app/_icons/Icon";
import clsx from "clsx";import { trimEmptyCountSegments } from "@/lib/count-segments";

import { parseDriveFolderId } from "@/lib/drive-link";
import { Masonry, aspectEstimate } from "../_components/Masonry";
import { versionFamilyKey } from "@/lib/group-creative-versions";
import ToolbarUpload from "../_components/ToolbarUpload";
import VideoThumb from "../_components/VideoThumb";
import { LibraryPackageFrame } from "../_components/Html5PackageFrame";
import { creativeMediaKind } from "@/lib/creative-media-kind";
import UploadQueuePanel, {
  useDropTarget,
  useUploadQueue,
  type QueueItem,
} from "../_components/UploadQueue";
import BatchUploadDialog, {
  type BatchColumn,
} from "../_components/BatchUploadDialog";
import MultiPill, {
  ALL_NONE_QUICK_SELECT,
  optionValue,
  withEmptyOption,
  type QuickPreset,
} from "../_components/MultiPill";

// Size-pill shortcuts. Each named preset toggles its own sizes (so social+iab
// can stack); "none" flips the whole list between all-selected and cleared.
const SIZE_QUICK_SELECT: { presets: QuickPreset[] } = {
  presets: [
    { label: "default", values: ["300x250", "1080x1080"] },
    { label: "social", values: ["1080x1080", "1200x628"] },
    { label: "iab", values: ["300x250", "300x600", "640x360", "970x250"] },
    { label: "none", values: "all-none" },
  ],
};
import ArchiveToggle from "../_components/ArchiveToggle";
import RightToolbar from "../_components/RightToolbar";
import PreviewHealth, { type PreviewStatus } from "./PreviewHealth";
import { previewRunScope } from "@/lib/preview-run-scope";
import CreativeDetailDialog from "./CreativeDetailDialog";
import DriveHealthCheck from "./DriveHealthCheck";
import MatrixDetailDialog from "./MatrixDetailDialog";
import ShareCreateDialog from "./ShareCreateDialog";
import ShareAddDialog from "./ShareAddDialog";
import { SelectableItem, SelectionActions, useSelection } from "../_components/Selection";
import { AppBrandTag } from "@/app/_components/AppBrandTag";
import {
  MatrixIframeTile,
  MatrixIframeCard,
  MatrixIframeListRow,
  templateMetaFor,
} from "../_components/MatrixIframeTile";
import {
  LibraryViewSwitcher,
  LIBRARY_VIEW_CODEC,
  type LibraryViewMode,
} from "../_components/LibraryViewSwitcher";
import {
  usePersistent,
  STRING_CODEC,
  SET_CODEC,
} from "../_components/usePersistent";
import {
  ListSortHeader,
  LIST_GRID_TEMPLATE_VERSIONS,
  LIST_SORT_CODEC,
  DEFAULT_SORT,
  formatListDate,
  listDateParts,
  sortListRows,
  type SortState,
} from "../_components/ListSortHeader";
import type { ParseRules } from "@/lib/parse-filename";
import { groupCreativeVersions } from "@/lib/group-creative-versions";
import type { Message, Audience, Topic } from "../matrix/types";
import { parseSearchQuery } from "@/lib/search-query";

type TemplateInfo = {
  name: string;
  sizes: string[];
  defaultSize: string | null;
  // D1: production type. "html" or undefined → iframe-render path; other
  // kinds use the static preview image from the template folder.
  kind?: "html" | "adobe" | "figma" | "after_effects";
  previewFile?: string | null;
  externalUrl?: string | null;
};

// Batch-window columns for a creative. Same keys the filename parser fills in,
// same order as the queue panel's per-item form.
const CREATIVE_UPLOAD_COLUMNS: BatchColumn[] = [
  { key: "brand", label: "Brand" },
  { key: "product", label: "Product" },
  { key: "type", label: "Type" },
  { key: "template", label: "Template" },
  { key: "mcNumber", label: "MC#" },
  { key: "mcVariant", label: "Variant" },
];

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

type Creative = {
  id: number;
  brand: string | null;
  product: string | null;
  type: string | null;
  template: string | null;
  bannerVersion: string | null;
  visualKeyword: string | null;
  copyKeyword: string | null;
  headline: string | null;
  mcNumber: number | null;
  mcVariant: string | null;
  fileId: string | null;
  fileName: string | null;
  fileFormat: string | null;
  fileSize: string | null;
  fileDimensions: string | null;
  comment: string | null;
  imageText: string | null;
  imageDescription: string | null;
  imageReadAt: string | null;
  driveFolderId: string | null;
  driveFolderName: string | null;
  driveFileId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

// The two worlds the library holds, in the matrix's own vocabulary. This is a
// PRESENTATION of the `kind` discriminator below, not a second one: DCO items
// are template renders, Agentic items are delivered files, and nothing else
// exists here — so the mapping is total and cannot drift.
const AXIS_DCO = "DCO";
const AXIS_AGENTIC = "Agentic";
const AXIS_OPTIONS = [AXIS_DCO, AXIS_AGENTIC];

// Library items mix two sources: real uploaded creatives (kind: "uploaded")
// and synthesized per-MC×size virtual creatives rendered live via /api/render
// (kind: "matrix"). Matrix items carry the underlying Message + size +
// templateName so the tile and detail dialog can render the iframe.
type LibraryItem =
  | (Creative & {
      kind: "uploaded";
      // Version family (filenames differing only in _nN): the item spreads the
      // LATEST version's row; siblings ride along for the dialog's stepper.
      groupKey: string;
      versions: Creative[];
      versionCount: number;
    })
  | (Creative & {
      kind: "matrix";
      message: Message;
      liveSize: string;
      liveTemplateName: string;
    });

function axisOf(item: LibraryItem): string {
  return item.kind === "matrix" ? AXIS_DCO : AXIS_AGENTIC;
}

type UploadedFile = {
  id: string;
  filename: string;
  mimeType: string | null;
  sizeBytes: number | null;
  dimensions: string | null;
};

// GET /api/previews/status — html MCs with absent/stale generated previews.
async function fetchJSON<T>(url: string): Promise<T> {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  return r.json();
}

// `upload:last` is resolved in this page, not in search-query.ts: the ids live
// here, and the generic parser stays free of a Creative Library concept. Pulled
// out of the query first, so the token still composes ("upload:last mc:328").
const UPLOAD_LAST = /(^|\s)upload:last(?=\s|$)/i;

function splitUploadToken(query: string): {
  wantLastUpload: boolean;
  rest: string;
} {
  if (!UPLOAD_LAST.test(query)) return { wantLastUpload: false, rest: query };
  return { wantLastUpload: true, rest: query.replace(UPLOAD_LAST, " ").trim() };
}

const SEARCH_HELP = [
  "Free text searches all fields. Prefixes: a: (audience), t: (topic),",
  "s: (strategy), p: (platform), mc: (MC#), date: and time: (when it was made,",
  'as the Created column shows it — for a matrix card that is when it last changed).',
  "date:today, date:yesterday, date:2026-09-16, date:2026-09, time:12:* — * matches any run.",
  "upload:last is the batch you just uploaded.",
  'AND implicit, OR explicit. Quote "two words" for phrases.',
].join(" ");

export default function CreativeLibrary() {
  const [search, setSearch] = usePersistent(
    "mm6_creative_library_filter_search",
    "",
    STRING_CODEC,
  );
  // What the last upload from this browser created, so "filter to these"
  // survives a reload. Ids as strings to reuse SET_CODEC.
  const [lastUpload, setLastUpload] = usePersistent<Set<string>>(
    "mm6_creative_library_last_upload",
    new Set(),
    SET_CODEC,
  );
  const [products, setProducts] = usePersistent<Set<string>>(
    "mm6_creative_library_filter_products",
    new Set(),
    SET_CODEC,
  );
  // The library's two worlds, named the way the matrix names them. `kind` is
  // already that split ("matrix" = a template rendered live for one size,
  // "uploaded" = a delivered file), so this filter only exposes it.
  //
  // A NEW storage key on purpose: the pill used to filter FILE TYPE
  // (html/image/video) under `..._filter_types`. Reusing that key would load a
  // saved {"image"} against DCO/Agentic options, match nothing, and open the
  // library empty — a saved preference turning into an apparent outage.
  const [axes, setAxes] = usePersistent<Set<string>>(
    "mm6_creative_library_filter_axis",
    new Set(),
    SET_CODEC,
  );
  const [sizes, setSizes] = usePersistent<Set<string>>(
    "mm6_creative_library_filter_sizes",
    new Set(),
    SET_CODEC,
  );
  const [uploadOpen, setUploadOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [view, setView] = usePersistent<LibraryViewMode>(
    "mm6_creative_library_view",
    "masonry",
    LIBRARY_VIEW_CODEC,
  );
  const [sort, setSort] = usePersistent<SortState>(
    "mm6_creative_library_sort",
    DEFAULT_SORT,
    LIST_SORT_CODEC,
  );
  const {
    selectorMode,
    selectedIds,
    enter: enterSelection,
    clear: clearSelection,
    toggle: toggleSelected,
    selectAll: selectAllFiltered,
    begin: beginSelection,
  } = useSelection();
  const [shareOpen, setShareOpen] = useState(false);
  const [shareAddOpen, setShareAddOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(search, 200);
  const [visibleCount, setVisibleCount] = useState(200);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const creativesQ = useQuery({
    queryKey: ["creatives", { showArchived }],
    queryFn: () =>
      fetchJSON<{ creatives: Creative[] }>(
        showArchived ? "/api/creatives?includeArchived=1" : "/api/creatives",
      ),
  });
  const filesQ = useQuery({
    queryKey: ["files", "creative"],
    queryFn: () =>
      fetchJSON<{ files: UploadedFile[] }>("/api/files?category=creative"),
  });
  const messagesQ = useQuery({
    queryKey: ["messages"],
    queryFn: () => fetchJSON<{ messages: Message[] }>("/api/messages"),
  });
  const audiencesQ = useQuery({
    queryKey: ["audiences"],
    queryFn: () => fetchJSON<{ audiences: Audience[] }>("/api/audiences"),
  });
  const topicsQ = useQuery({
    queryKey: ["topics"],
    queryFn: () => fetchJSON<{ topics: Topic[] }>("/api/topics"),
  });
  const templatesQ = useQuery({
    queryKey: ["templates", "folders"],
    queryFn: () =>
      fetchJSON<{ templates: TemplateInfo[] }>("/api/templates/folders"),
  });
  const rulesQ = useQuery({
    queryKey: ["parsingRules"],
    queryFn: () => fetchJSON<{ rules: ParseRules }>("/api/config/parsing-rules"),
  });
  const parsingRules = rulesQ.data?.rules ?? {};

  const previewStatusQ = useQuery({
    queryKey: ["previews", "status"],
    queryFn: () => fetchJSON<PreviewStatus>("/api/previews/status"),
  });

  const qcCommit = useQueryClient();
  const queue = useUploadQueue({
    category: "creative",
    parsingRules,
    commitItem: async (item: QueueItem) => {
      if (!item.uploadedFileId) throw new Error("file not uploaded");
      const r = await fetch("/api/creatives", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: item.metadata.brand || null,
          product: item.metadata.product || null,
          type: item.metadata.type || null,
          template: item.metadata.template || null,
          visualKeyword: item.metadata.visualKeyword || null,
          mcNumber: item.metadata.mcNumber
            ? Number(item.metadata.mcNumber)
            : null,
          mcVariant: item.metadata.mcVariant || null,
          comment: item.metadata.comment || null,
          driveFolderUrl: item.metadata.driveFolderUrl || null,
          fileId: item.uploadedFileId,
          fileName: item.uploadedFilename,
          fileSize: item.uploadedSize ? String(item.uploadedSize) : null,
          fileDimensions: item.uploadedDimensions,
        }),
      });
      if (!r.ok) throw new Error(await r.text());
      const body = (await r.json()) as { creative: { id: number } };
      return body.creative.id;
    },
    onAllDone: (createdIds) => {
      if (createdIds.length > 0) {
        setLastUpload(new Set(createdIds.map(String)));
      }
      qcCommit.invalidateQueries({ queryKey: ["creatives"] });
      qcCommit.invalidateQueries({ queryKey: ["files", "creative"] });
    },
  });
  const drop = useDropTarget(queue.addFiles);

  const creatives = creativesQ.data?.creatives ?? [];

  // The highest version already in the library, per version family. A dropped
  // file whose family is in here is not a new creative — it is the next version
  // of one, and the upload table says so before anything is saved.
  const highestVersionByFamily = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of creatives) {
      if (!c.fileName) continue;
      const family = versionFamilyKey(c.fileName);
      if (!family) continue;
      m.set(family.key, Math.max(m.get(family.key) ?? 0, family.version));
    }
    return m;
  }, [creatives]);

  function uploadFileNote(item: QueueItem) {
    const family = versionFamilyKey(item.file.name);
    if (!family) return null;
    const existing = highestVersionByFamily.get(family.key);
    if (existing === undefined) {
      return (
        <div className="upload-version-note mt-0.5 text-[10px] text-slate-400">
          v{family.version} · new
        </div>
      );
    }
    // Same or lower number against something already stored: the library keeps
    // the highest version of a family, so this file would not become the one on
    // display. Worth saying out loud rather than letting it land silently.
    const stale = family.version <= existing;
    return (
      <div
        className={clsx(
          "upload-version-note mt-0.5 text-[10px]",
          stale ? "text-amber-700" : "text-emerald-700",
        )}
        title={
          stale
            ? `The library already holds v${existing} of this file and shows the highest version, so this one would not replace it.`
            : `Matches a creative already in the library — saving this makes it v${family.version}.`
        }
      >
        {stale
          ? `v${family.version} · already have v${existing}`
          : `v${existing} → v${family.version}`}
      </div>
    );
  }

  // Both upload views offer this; both land on the same query, so the box shows
  // what is being filtered and the token can be edited or removed by hand.
  // The pill filters are cleared too: they persist, so a Product pick from an
  // earlier session would hide a batch of another product and the upload would
  // look lost.
  function filterToUploaded() {
    setProducts(new Set());
    setAxes(new Set());
    setSizes(new Set());
    setSearch("upload:last");
    setUploadOpen(false);
    queue.setOpen(false);
  }
  const files = filesQ.data?.files ?? [];
  const messages = messagesQ.data?.messages ?? [];
  const audiences = audiencesQ.data?.audiences ?? [];
  const topics = topicsQ.data?.topics ?? [];
  const templates = templatesQ.data?.templates ?? [];
  const filesById = useMemo(
    () => new Map(files.map((f) => [f.id, f])),
    [files],
  );
  const audienceProductMap = useMemo(
    () => new Map(audiences.map((a) => [a.key, a.product])),
    [audiences],
  );
  const audienceMap = useMemo(
    () => new Map(audiences.map((a) => [a.key, a])),
    [audiences],
  );
  const topicMap = useMemo(
    () => new Map(topics.map((t) => [t.key, t])),
    [topics],
  );
  const templateMap = useMemo(
    () => new Map(templates.map((t) => [t.name, t])),
    [templates],
  );

  // Synthesize one virtual creative per (MC number, variant, size). The same
  // MC may appear across multiple audiences in the messages table — they
  // share content, so we dedupe by `${number}|${variant}|${size}`. Status
  // filter: live nézet csak ACTIVE-ot mutat; archived nézet minden egyebet
  // (PREVIEW/APPROVED/INACTIVE/DEAD). DRAFT nem jut idáig: a rács adata
  // placed-only, a draftnak pedig nincs cellája.
  const matrixItems: LibraryItem[] = useMemo(() => {
    if (messages.length === 0 || templates.length === 0) return [];
    const seen = new Set<string>();
    const out: LibraryItem[] = [];
    for (const m of messages) {
      if (!m.template) continue;
      const tinfo = templateMap.get(m.template);
      if (!tinfo || tinfo.sizes.length === 0) continue;
      const isActive = (m.status ?? "").toUpperCase() === "ACTIVE";
      if (showArchived ? isActive : !isActive) continue;
      const product = audienceProductMap.get(m.audience) ?? null;
      const variant = m.variant ?? "";
      for (let i = 0; i < tinfo.sizes.length; i++) {
        const size = tinfo.sizes[i]!;
        const dedupKey = `${m.number}|${variant}|${size}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        out.push({
          kind: "matrix",
          id: -(m.id * 1000 + i + 1),
          brand: null,
          product,
          type: "html",
          template: m.template,
          bannerVersion: null,
          visualKeyword: null,
          copyKeyword: null,
          headline: null,
          mcNumber: m.number,
          mcVariant: variant,
          fileId: null,
          fileName: `MC${m.number}${variant} · ${size}`,
          fileFormat: "html",
          fileSize: null,
          fileDimensions: size,
          comment: null,
          // A DCO tile is a live render of the template: its words are the
          // message's own copy, which the search string already pulls in below.
          // Nothing was read off a picture here.
          imageText: null,
          imageDescription: null,
          imageReadAt: null,
          // A matrix tile is rendered live from the template, not delivered as
          // a file — there is nothing on Drive to point at.
          driveFolderId: null,
          driveFolderName: null,
          driveFileId: null,
          version: m.version,
          createdAt: m.updatedAt,
          updatedAt: m.updatedAt,
          archivedAt: null,
          message: m,
          liveSize: size,
          liveTemplateName: m.template,
        });
      }
    }
    return out;
  }, [messages, templates, audienceProductMap, templateMap, showArchived]);

  const items: LibraryItem[] = useMemo(() => {
    const uploaded: LibraryItem[] = groupCreativeVersions(creatives).map((g) => ({
      ...g.latest,
      kind: "uploaded",
      groupKey: g.groupKey,
      versions: g.versions,
      versionCount: g.versions.length,
    }));
    return [...uploaded, ...matrixItems];
  }, [creatives, matrixItems]);

  const productOptions = useMemo(() => {
    const s = new Set<string>();
    for (const c of items) if (c.product) s.add(c.product);
    return [...s].sort();
  }, [items]);
  // [DCO, Agentic] per product: matrix cells rendered from a template versus
  // delivered files. Counted over the whole set — the product filter is this
  // pill's own, and counting after it would leave every unselected option at 0.
  const productCounts = useMemo(() => {
    const out: Record<string, number[]> = {};
    for (const c of items) {
      const v = optionValue(c.product);
      const cur = out[v] ?? [0, 0];
      cur[c.kind === "matrix" ? 0 : 1] += 1;
      out[v] = cur;
    }
    return trimEmptyCountSegments(out, [AXIS_DCO, AXIS_AGENTIC]);
  }, [items]);
  // The pill's list; the upload window's suggestions below stay value-only.
  const productFilterOptions = useMemo(
    () => withEmptyOption(productOptions, items.some((c) => !c.product)),
    [productOptions, items],
  );
  const typeOptions = useMemo(() => {
    const s = new Set<string>();
    for (const c of items) if (c.type) s.add(c.type);
    return [...s].sort();
  }, [items]);
  // Datalist suggestions for the big upload window — the values already in the
  // library, so a batch stays consistent with what is there without locking the
  // field (the filename parser can produce a value nobody has used yet).
  const uploadColumnOptions = useMemo(
    () => ({
      product: productOptions,
      type: typeOptions,
      template: templates.map((t) => t.name),
    }),
    [productOptions, typeOptions, templates],
  );
  const sizeOptions = useMemo(() => {
    const s = new Set<string>();
    for (const c of items) if (c.fileDimensions) s.add(c.fileDimensions);
    return [...s].sort((a, b) => {
      const [aw = 0] = a.split("x").map(Number);
      const [bw = 0] = b.split("x").map(Number);
      return aw - bw || a.localeCompare(b);
    });
  }, [items]);

  const { wantLastUpload, rest: searchRest } = useMemo(
    () => splitUploadToken(debouncedSearch),
    [debouncedSearch],
  );
  const predicate = useMemo(() => parseSearchQuery(searchRest), [searchRest]);
  const filtered = useMemo(() => {
    return items.filter((c) => {
      if (wantLastUpload) {
        // An upload can land as a new VERSION of an existing family, and the
        // list shows one row per family. So the row matches if any version in
        // it was created by that batch, not just the latest one on display.
        if (c.kind !== "uploaded") return false;
        if (!c.versions.some((v) => lastUpload.has(String(v.id)))) return false;
      }
      if (products.size > 0 && !products.has(optionValue(c.product))) {
        return false;
      }
      if (axes.size > 0 && !axes.has(axisOf(c))) {
        return false;
      }
      if (sizes.size > 0 && (!c.fileDimensions || !sizes.has(c.fileDimensions))) {
        return false;
      }
      const mc =
        c.mcNumber !== null
          ? `mc${c.mcNumber}${c.mcVariant ?? ""}`.toLowerCase()
          : "";
      let audience = "";
      let topic = "";
      let strategy = "";
      let platform = "";
      // `imageText` / `imageDescription` are what the PICTURE says, read off the
      // file. An uploaded creative has no matrix copy behind it, so without
      // these the only way to find one was its filename and its keywords.
      let free = `${c.fileName ?? ""} ${c.brand ?? ""} ${c.product ?? ""} ${c.template ?? ""} ${c.visualKeyword ?? ""} ${c.copyKeyword ?? ""} ${c.comment ?? ""} ${c.imageText ?? ""} ${c.imageDescription ?? ""}`;
      if (c.kind === "matrix") {
        const m = c.message;
        const a = audienceMap.get(m.audience);
        const t = topicMap.get(m.topic);
        audience = `${m.audience} ${a?.name ?? ""}`;
        topic = `${m.topic} ${t?.name ?? ""}`;
        strategy = a?.strategy ?? "";
        platform = a?.buyingPlatform ?? "";
        free += ` ${m.headline ?? ""} ${m.copy1 ?? ""} ${m.copy2 ?? ""} ${m.disclaimer ?? ""} ${m.name ?? ""} ${m.cta ?? ""} ${m.pmmid ?? ""} ${audience} ${topic} ${strategy} ${platform} ${a?.lineitemId ?? ""} ${a?.comment ?? ""} ${t?.comment ?? ""}`;
      }
      // Read from the same value the Created column renders, so `date:today`
      // and a row that reads "today" can never disagree.
      const created = listDateParts(c.createdAt);
      return predicate({
        audience: audience.toLowerCase(),
        topic: topic.toLowerCase(),
        strategy: strategy.toLowerCase(),
        platform: platform.toLowerCase(),
        mc,
        free: free.toLowerCase(),
        createdDate: created.date,
        createdTime: created.time,
      });
    });
  }, [
    items,
    products,
    axes,
    sizes,
    predicate,
    audienceMap,
    topicMap,
    wantLastUpload,
    lastUpload,
  ]);

  // Every audience copy of each MC in view, not only the row its tile was
  // built from — see previewRunScope.
  const previewScope = useMemo(
    () =>
      previewRunScope(
        filtered.flatMap((c) => (c.kind === "matrix" ? [c.message] : [])),
        messages,
      ),
    [filtered, messages],
  );

  const sorted = useMemo(() => sortListRows(filtered, sort), [filtered, sort]);

  useEffect(() => {
    setVisibleCount(200);
  }, [products, axes, sizes, debouncedSearch, view, sort]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => c + 200);
        }
      },
      { root: scrollRef.current, rootMargin: "400px" },
    );
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, [sorted.length, visibleCount]);

  const visible = useMemo(
    () => sorted.slice(0, visibleCount),
    [sorted, visibleCount],
  );

  const qc = useQueryClient();

  // Resolve selected items into the two id streams the share-galleries
  // endpoint accepts. Matrix-kind tiles preserve their (messageId, size) pair
  // so the share viewer can render each banner at the size the user picked.
  // Uploaded creatives contribute their creatives.id.
  const { selectedMatrixPairs, selectedCreativeIds } = useMemo(() => {
    const seen = new Set<string>();
    const matrix: Array<{ messageId: number; size: string }> = [];
    const creatives = new Set<number>();
    // Walk the SORTED list first, so a share is built in the order the person
    // is looking at rather than in whatever order the rows arrived. `items`
    // follows, to keep anything that was selected before the filter changed —
    // a selection must not quietly shrink because a row scrolled out of scope.
    for (const c of [...sorted, ...items]) {
      if (!selectedIds.has(c.id)) continue;
      if (c.kind === "matrix") {
        const key = `${c.message.id}|${c.liveSize}`;
        if (seen.has(key)) continue;
        seen.add(key);
        matrix.push({ messageId: c.message.id, size: c.liveSize });
      } else {
        creatives.add(c.id);
      }
    }
    return {
      selectedMatrixPairs: matrix,
      // A Set keeps insertion order, so this is the sorted order above.
      selectedCreativeIds: Array.from(creatives),
    };
  }, [sorted, items, selectedIds]);

  return (
    <div className="creative-library flex h-full">
      <div className="creative-library__content flex flex-1 flex-col overflow-hidden">
        <Toolbar
          search={search}
          setSearch={setSearch}
          productOptions={productFilterOptions}
          productCounts={productCounts.counts}
          productCountLabels={productCounts.labels}
          products={products}
          setProducts={setProducts}
          axes={axes}
          setAxes={setAxes}
          sizeOptions={sizeOptions}
          sizes={sizes}
          setSizes={setSizes}
          total={items.length}
          visible={filtered.length}
        />

        <div
          ref={scrollRef}
          className={clsx(
            "creative-library__scroll relative flex-1 overflow-auto transition",
            view === "list" ? "p-0" : "p-4",
            drop.over && "bg-slate-100 ring-2 ring-inset ring-slate-900",
          )}
          {...drop.handlers}
        >
          {drop.over ? (
            <div className="drop-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="drop-overlay__message rounded-xl bg-slate-900/90 px-5 py-3 text-sm font-medium text-white">
                Drop files to queue them
              </div>
            </div>
          ) : null}
          {creativesQ.isLoading || messagesQ.isLoading || templatesQ.isLoading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              <Icon name="spinner" className="mr-2 size-4 animate-spin" />
              Loading…
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              empty={items.length === 0}
              noUploadRecorded={wantLastUpload && lastUpload.size === 0}
              onUpload={() => setUploadOpen(true)}
            />
          ) : (
            <>
              {view === "masonry" ? (
                <div className="creative-library__view creative-library__view--masonry">
                  <Masonry
                    items={visible}
                    itemKey={(c) => (c.kind === "uploaded" ? c.groupKey : c.id)}
                    // Every tile's shape is known up front — a matrix render
                    // from its banner size, a delivered file from its stored
                    // dimensions. Without this the grid fell back to dealing
                    // tiles round-robin, which with banners from 970x250 to
                    // 300x600 left the columns ragged and scattered items that
                    // belong together across the page.
                    estimateHeight={(c, colWidth) =>
                      aspectEstimate(
                        c.kind === "uploaded" ? c.fileDimensions : c.liveSize,
                        colWidth,
                      )
                    }
                    render={(c) => (
                      <SelectableItem
                        id={c.id}
                        selectorMode={selectorMode}
                        selected={selectedIds.has(c.id)}
                        onLongPress={beginSelection}
                        onSelect={toggleSelected}
                      >
                        {c.kind === "matrix" ? (
                          <MatrixIframeTile
                            message={c.message}
                            templateName={c.liveTemplateName}
                            size={c.liveSize}
                            templateMeta={templateMetaFor(templateMap.get(c.liveTemplateName))}
                            quietConsole
                            onOpen={() => setDetailId(c.id)}
                          />
                        ) : (
                          <ImageTile
                            creative={c}
                            file={c.fileId ? filesById.get(c.fileId) : undefined}
                            onOpen={() => setDetailId(c.id)}
                          />
                        )}
                      </SelectableItem>
                    )}
                  />
                </div>
              ) : view === "grid" ? (
                <div className="creative-library__view creative-library__view--grid grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {visible.map((c) => (
                    <SelectableItem
                      key={c.id}
                      id={c.id}
                      selectorMode={selectorMode}
                      selected={selectedIds.has(c.id)}
                      onLongPress={beginSelection}
                      onSelect={toggleSelected}
                    >
                      {c.kind === "matrix" ? (
                        <MatrixIframeCard
                          message={c.message}
                          templateName={c.liveTemplateName}
                          size={c.liveSize}
                          product={c.product}
                          templateMeta={templateMetaFor(templateMap.get(c.liveTemplateName))}
                          quietConsole
                          onOpen={() => setDetailId(c.id)}
                        />
                      ) : (
                        <Card
                          creative={c}
                          file={c.fileId ? filesById.get(c.fileId) : undefined}
                          onOpen={() => setDetailId(c.id)}
                        />
                      )}
                    </SelectableItem>
                  ))}
                </div>
              ) : (
                <div className="creative-library__view creative-library__view--list flex flex-col">
                  <ListSortHeader sort={sort} onChange={setSort} withVersions />
                  {visible.map((c) => (
                    <SelectableItem
                      key={c.id}
                      id={c.id}
                      selectorMode={selectorMode}
                      selected={selectedIds.has(c.id)}
                      onLongPress={beginSelection}
                      onSelect={toggleSelected}
                    >
                      {c.kind === "matrix" ? (
                        <MatrixIframeListRow
                          message={c.message}
                          templateName={c.liveTemplateName}
                          size={c.liveSize}
                          product={c.product}
                          createdAt={c.createdAt}
                          updatedAt={c.updatedAt}
                          templateMeta={templateMetaFor(templateMap.get(c.liveTemplateName))}
                          quietConsole
                          onOpen={() => setDetailId(c.id)}
                        />
                      ) : (
                        <ListRow
                          creative={c}
                          file={c.fileId ? filesById.get(c.fileId) : undefined}
                          onOpen={() => setDetailId(c.id)}
                        />
                      )}
                    </SelectableItem>
                  ))}
                </div>
              )}
              {visibleCount < sorted.length ? (
                <div ref={sentinelRef} className="h-1 w-full" aria-hidden />
              ) : null}
            </>
          )}
        </div>

        {/* One queue, two views: the floating panel while you work on the page,
            the big window when you want the whole batch as a table. */}
        <UploadQueuePanel
          queue={queue}
          onFilterToUploaded={filterToUploaded}
          onExpand={() => setUploadOpen(true)}
          batchForm={({ applyToAll, count }) => (
            <DriveFolderBatchField applyToAll={applyToAll} count={count} compact />
          )}
        />

        <BatchUploadDialog
          open={uploadOpen}
          queue={queue}
          title="Upload creatives"
          block="creative-upload"
          columns={CREATIVE_UPLOAD_COLUMNS}
          optionsFor={uploadColumnOptions}
          onFilterToUploaded={filterToUploaded}
          fileNote={uploadFileNote}
          batchForm={({ applyToAll, count }) => (
            <DriveFolderBatchField applyToAll={applyToAll} count={count} />
          )}
          onClose={() => setUploadOpen(false)}
        />

        <ShareCreateDialog
          open={shareOpen}
          matrix={selectedMatrixPairs}
          creativeIds={selectedCreativeIds}
          assetIds={[]}
          onClose={() => setShareOpen(false)}
          onCreated={clearSelection}
        />

        <ShareAddDialog
          open={shareAddOpen}
          matrix={selectedMatrixPairs}
          creativeIds={selectedCreativeIds}
          assetIds={[]}
          onClose={() => setShareAddOpen(false)}
          onAdded={clearSelection}
        />

        {detailId !== null
          ? (() => {
              const c =
                sorted.find((x) => x.id === detailId) ??
                items.find((x) => x.id === detailId);
              if (!c) return null;
              if (c.kind === "matrix") {
                return (
                  <MatrixDetailDialog
                    item={{
                      id: c.id,
                      message: c.message,
                      liveSize: c.liveSize,
                      liveTemplateName: c.liveTemplateName,
                      product: c.product,
                    }}
                    navItems={sorted}
                    onJump={(id) => setDetailId(id)}
                    onClose={() => setDetailId(null)}
                  />
                );
              }
              return (
                <CreativeDetailDialog
                  creative={c}
                  creatives={sorted}
                  versions={c.versions}
                  filesById={filesById}
                  onJump={(id) => setDetailId(id)}
                  onClose={() => setDetailId(null)}
                />
              );
            })()
          : null}
      </div>

      <RightToolbar storageKey="mm6_creative_library_right_toolbar_open">
        {(collapsed) => {
          const selectionBlock = (
            <SelectionActions
              collapsed={collapsed}
              selectorMode={selectorMode}
              count={selectedIds.size}
              filteredCount={filtered.length}
              unselectedFilteredCount={
                filtered.filter((c) => !selectedIds.has(c.id)).length
              }
              noun="creative"
              onEnter={enterSelection}
              onSelectAll={() => selectAllFiltered(filtered.map((c) => c.id))}
              onShare={() => setShareOpen(true)}
              onAddToShared={() => setShareAddOpen(true)}
              onCancel={clearSelection}
            />
          );
          const content = (
            <>
              {selectionBlock}
              <LibraryViewSwitcher view={view} setView={setView} collapsed={collapsed} />
              <DriveHealthCheck
                collapsed={collapsed}
                creatives={filtered.flatMap((c) =>
                  c.kind === "uploaded"
                    ? [
                        {
                          id: c.id,
                          fileName: c.fileName,
                          driveFolderId: c.driveFolderId,
                          driveFileId: c.driveFileId,
                        },
                      ]
                    : [],
                )}
              />
              <PreviewHealth
                collapsed={collapsed}
                status={previewStatusQ.data}
                messageIds={previewScope.messageIds}
                mcCount={previewScope.mcCount}
              />
              <ArchiveToggle
                showArchived={showArchived}
                onChange={setShowArchived}
                collapsed={collapsed}
                className="mt-auto"
              />
              <ToolbarUpload
                collapsed={collapsed}
                help="Drop creatives to queue them straight away, or click to open the batch dialog."
                onActivate={() => setUploadOpen(true)}
                onFiles={queue.addFiles}
              />
            </>
          );
          return collapsed ? content : <div className="flex h-full flex-col gap-3">{content}</div>;
        }}
      </RightToolbar>
    </div>
  );
}

function Toolbar({
  search,
  setSearch,
  productOptions,
  productCounts,
  productCountLabels,
  products,
  setProducts,
  axes,
  setAxes,
  sizeOptions,
  sizes,
  setSizes,
  total,
  visible,
}: {
  search: string;
  setSearch: (s: string) => void;
  productOptions: string[];
  /** Per product, one number per surviving segment. */
  productCounts: Record<string, number[]>;
  productCountLabels: string[];
  products: Set<string>;
  setProducts: (s: Set<string>) => void;
  axes: Set<string>;
  setAxes: (s: Set<string>) => void;
  sizeOptions: string[];
  sizes: Set<string>;
  setSizes: (s: Set<string>) => void;
  total: number;
  visible: number;
}) {
  const activeFilters = products.size + axes.size + sizes.size + (search ? 1 : 0);
  return (
    <div className="toolbar creative-library__toolbar sticky top-0 z-10 flex min-h-12 flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4">
      <AppBrandTag />
      <div className="flex items-baseline gap-2">
        <div className="toolbar__title text-sm font-semibold text-slate-900">Creative Library</div>
      </div>

      <MultiPill
        label="Type"
        values={axes}
        options={AXIS_OPTIONS}
        onChange={setAxes}
      />

      <div className="input-box input-box--with-icon relative">
        <Icon name="filter" className="input-box__icon pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          placeholder="Filter… a: t: s: p: mc: date: time: OR …"
          title={SEARCH_HELP}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-box__field w-72 rounded-md border border-slate-300 py-1 pl-7 pr-2 text-xs focus:border-slate-500 focus:outline-none"
        />
      </div>

      <MultiPill
        label="Product"
        values={products}
        options={productOptions}
        optionCounts={productCounts}
        countLabels={productCountLabels}
        quickSelect={ALL_NONE_QUICK_SELECT}
        onChange={setProducts}
      />
      <MultiPill label="Size" values={sizes} options={sizeOptions} quickSelect={SIZE_QUICK_SELECT} onChange={setSizes} />

      {activeFilters > 0 ? (
        <button
          onClick={() => {
            setProducts(new Set());
            setAxes(new Set());
            setSizes(new Set());
            setSearch("");
          }}
          className="toolbar-btn flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
        >
          <Icon name="close" className="size-3" />
          Clear
        </button>
      ) : null}

      <div className="toolbar__count ml-auto text-[11px] text-slate-500">
        {visible}/{total} creatives
      </div>
    </div>
  );
}

function Card({
  creative,
  file,
  onOpen,
}: {
  creative: Creative;
  file: UploadedFile | undefined;
  onOpen: () => void;
}) {
  const kind = creativeMediaKind(file?.mimeType, creative.fileName);
  const isImage = kind === "image";
  const isVideo = kind === "video";
  const mcLabel =
    creative.mcNumber !== null
      ? `MC${creative.mcNumber}${creative.mcVariant ?? ""}`
      : null;
  const archived = creative.archivedAt !== null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={clsx(
        "creative-card group block w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-left transition hover:border-slate-400 hover:shadow-md [content-visibility:auto] [contain-intrinsic-size:auto_220px]",
        archived && "row--archived",
      )}
    >
      <div className="creative-card__thumb thumb-checker relative aspect-[4/3]">
        {kind === "html5" && creative.fileId ? (
          <LibraryPackageFrame
            fileId={creative.fileId}
            size={creative.fileDimensions}
            mode="fit-rect"
            title={creative.fileName ?? "HTML5 creative"}
          />
        ) : isImage && creative.fileId ? (
          <img
            src={`/api/files/${creative.fileId}/thumbnail?w=240`}
            alt={creative.fileName ?? "creative"}
            className="size-full object-contain"
            loading="lazy"
            decoding="async"
          />
        ) : isVideo && creative.fileId ? (
          <VideoThumb
            fileId={creative.fileId}
            alt={creative.fileName ?? "creative"}
            wrapperClassName="size-full"
            imgClassName="size-full object-contain"
            width={400}
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-slate-50 text-slate-300">
            <Icon name="image" className="size-8" />
          </div>
        )}
      </div>
      <div className="creative-card__meta p-2 text-xs">
        <div className="flex items-baseline gap-2">
          {mcLabel ? (
            <span className="creative-card__mc font-mono font-semibold text-slate-900">{mcLabel}</span>
          ) : null}
          <span className="creative-card__filename row--archived__filename truncate text-slate-700" title={creative.fileName ?? ""}>
            {creative.fileName ?? "(no file)"}
          </span>
        </div>
        <div className="creative-card__tags mt-0.5 flex flex-wrap gap-1 text-[10px] text-slate-500">
          {creative.brand ? <span className="tag-chip">{creative.brand}</span> : null}
          {creative.product ? <span className="tag-chip">· {creative.product}</span> : null}
          {creative.template ? <span className="tag-chip">· {creative.template}</span> : null}
          {creative.fileDimensions ? <span className="tag-chip">· {creative.fileDimensions}</span> : null}
        </div>
      </div>
    </button>
  );
}

function ImageTile({
  creative,
  file,
  onOpen,
}: {
  creative: Creative;
  file: UploadedFile | undefined;
  onOpen: () => void;
}) {
  const kind = creativeMediaKind(file?.mimeType, creative.fileName);
  const isImage = kind === "image";
  const isVideo = kind === "video";
  const archived = creative.archivedAt !== null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={clsx(
        "media-tile thumb-checker group block w-full overflow-hidden rounded-md [content-visibility:auto] [contain-intrinsic-size:auto_300px]",
        archived && "row--archived",
      )}
    >
      {kind === "html5" && creative.fileId ? (
        <LibraryPackageFrame
          fileId={creative.fileId}
          size={creative.fileDimensions}
          mode="fill-width"
          title={creative.fileName ?? "HTML5 creative"}
        />
      ) : isImage && creative.fileId ? (
        <img
          src={`/api/files/${creative.fileId}/thumbnail?w=320`}
          alt={creative.fileName ?? "creative"}
          className="media-tile__image block w-full"
          loading="lazy"
          decoding="async"
        />
      ) : isVideo && creative.fileId ? (
        <VideoThumb
          fileId={creative.fileId}
          alt={creative.fileName ?? "creative"}
          imgClassName="media-tile__image block w-full"
          width={400}
        />
      ) : (
        <div className="media-tile__placeholder flex aspect-[4/3] items-center justify-center bg-slate-50 text-slate-300">
          <Icon name="image" className="size-8" />
        </div>
      )}
    </button>
  );
}

function ListRow({
  creative,
  file,
  onOpen,
}: {
  creative: Creative & { versionCount?: number };
  file: UploadedFile | undefined;
  onOpen: () => void;
}) {
  const kind = creativeMediaKind(file?.mimeType, creative.fileName);
  // A 40px row thumb shows a package's poster — the thumbnail route answers
  // one for it — rather than running the banner at a sixth of its size.
  const isImage = kind === "image" || kind === "html5";
  const isVideo = kind === "video";
  const mcLabel =
    creative.mcNumber !== null
      ? `MC${creative.mcNumber}${creative.mcVariant ?? ""}`
      : null;
  const archived = creative.archivedAt !== null;
  const createdTitle = creative.createdAt ? new Date(creative.createdAt).toLocaleString() : "";
  const updatedTitle = creative.updatedAt ? new Date(creative.updatedAt).toLocaleString() : "";
  return (
    <button
      type="button"
      onClick={onOpen}
      className={clsx(
        "creative-row group grid w-full items-center border-b border-slate-100 bg-white text-left text-xs transition hover:bg-slate-50 [content-visibility:auto] [contain-intrinsic-size:auto_52px]",
        archived && "row--archived",
      )}
      style={{ gridTemplateColumns: LIST_GRID_TEMPLATE_VERSIONS }}
    >
      <div className="creative-row__thumb thumb-checker my-1 ml-2 mr-0 size-10 shrink-0 overflow-hidden rounded border border-slate-200">
        {isImage && creative.fileId ? (
          <img
            src={`/api/files/${creative.fileId}/thumbnail?w=96`}
            alt={creative.fileName ?? "creative"}
            className="size-full object-contain"
            loading="lazy"
            decoding="async"
          />
        ) : isVideo && creative.fileId ? (
          <VideoThumb
            fileId={creative.fileId}
            alt={creative.fileName ?? "creative"}
            wrapperClassName="size-full"
            imgClassName="size-full object-contain"
            width={96}
            scrub={false}
            compact
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-slate-50 text-slate-300">
            <Icon name="image" className="size-5" />
          </div>
        )}
      </div>
      <div className="creative-row__mc truncate border-r border-slate-100 px-3 py-2 font-mono text-[11px] font-semibold text-slate-900">
        {mcLabel ?? "—"}
      </div>
      <div className="creative-row__name min-w-0 border-r border-slate-100 px-3 py-2">
        <span
          className="creative-row__filename row--archived__filename block truncate text-slate-700"
          title={creative.fileName ?? ""}
        >
          {creative.fileName ?? "(no file)"}
        </span>
      </div>
      <div
        className="creative-row__product truncate border-r border-slate-100 px-3 py-2 text-slate-600"
        title={creative.product ?? ""}
      >
        {creative.product ?? "—"}
      </div>
      <div className="creative-row__type truncate border-r border-slate-100 px-3 py-2 text-slate-600">
        {creative.type ?? "—"}
      </div>
      <div className="creative-row__size truncate border-r border-slate-100 px-3 py-2 font-mono text-[11px] text-slate-600">
        {creative.fileDimensions ?? "—"}
      </div>
      <div className="creative-row__versions truncate border-r border-slate-100 px-3 py-2 text-slate-600">
        {creative.versionCount != null && creative.versionCount > 1
          ? `${creative.versionCount} versions`
          : "—"}
      </div>
      <div
        className="creative-row__created truncate border-r border-slate-100 px-3 py-2 text-slate-500"
        title={createdTitle}
      >
        {formatListDate(creative.createdAt)}
      </div>
      <div
        className="creative-row__updated truncate px-3 py-2 text-slate-500"
        title={updatedTitle}
      >
        {formatListDate(creative.updatedAt)}
      </div>
    </button>
  );
}

const inputCls =
  "input-box w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-slate-500 focus:outline-none";

// The Drive parent folder is a property of the whole delivery batch, not of one
// file: you paste the folder link once and it lands on every queued creative
// (including files dropped afterwards). Per-creative correction happens later in
// the detail dialog — a full URL would not fit the per-item field grid.
function DriveFolderBatchField({
  applyToAll,
  count,
  compact = false,
}: {
  applyToAll: (patch: Record<string, string>) => void;
  count: number;
  /** Floating panel: the icon says what the field is, so the label and the
   *  idle hint go. What the field has to report — a bad link, or that it was
   *  applied — still shows; that is feedback, not decoration. */
  compact?: boolean;
}) {
  const [value, setValue] = useState("");
  const folderId = parseDriveFolderId(value);
  const invalid = value.trim() !== "" && folderId === null;

  // Re-apply on every new drop, so late arrivals inherit the same folder.
  useEffect(() => {
    if (folderId) applyToAll({ driveFolderUrl: value });
  }, [folderId, value, count, applyToAll]);

  const hint = invalid
    ? "Not a Drive folder link — paste the folder, not a file."
    : folderId
      ? `Applied to all ${count} file${count === 1 ? "" : "s"} in this batch.`
      : compact
        ? null
        : "Optional — the direct file link is resolved from it.";

  const input = (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder="https://drive.google.com/drive/folders/…"
      className={clsx(
        "input-box w-full rounded border px-1.5 py-0.5 text-xs focus:outline-none",
        invalid
          ? "border-red-400 focus:border-red-500"
          : "border-slate-200 focus:border-slate-500",
      )}
    />
  );

  return (
    <label className="drive-folder-field form-field block">
      {compact ? (
        <div className="drive-folder-field__row flex items-center gap-2">
          <span title="Drive parent folder link" className="flex shrink-0">
            <Icon name="google-drive" className="size-4 text-slate-500" />
          </span>
          {input}
        </div>
      ) : (
        <>
          <div className="form-field__label mb-0.5 text-[9px] uppercase tracking-wide text-slate-500">
            Drive parent folder link
          </div>
          {input}
        </>
      )}
      {hint ? (
        <div
          className={clsx(
            "form-field__hint mt-0.5 text-[10px]",
            invalid ? "text-red-600" : "text-slate-500",
            compact && "pl-6",
          )}
        >
          {hint}
        </div>
      ) : null}
    </label>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="form-field block">
      <div className="form-field__label mb-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
        {label}
      </div>
      {children}
    </label>
  );
}

function EmptyState({
  empty,
  noUploadRecorded,
  onUpload,
}: {
  empty: boolean;
  /** `upload:last` was asked for, but this browser has not saved an upload
   *  since the feature shipped — which otherwise looks exactly like a filter
   *  that matches nothing, and reads as a broken filter. */
  noUploadRecorded: boolean;
  onUpload: () => void;
}) {
  const title = empty
    ? "No creatives yet"
    : noUploadRecorded
      ? "No upload recorded in this browser"
      : "No creatives match the filters";
  const hint = empty
    ? "Upload an HTML banner, a static image, or a video clip."
    : noUploadRecorded
      ? "upload:last points at the batch this browser saved most recently. Upload something, then use “Filter to these” — an upload made before this filter existed was never recorded."
      : "Clear filters or adjust the search to see all creatives.";
  return (
    <div className="flex h-full items-center justify-center">
      <div className="empty-state creative-library__empty max-w-md rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <Icon name="image" className="empty-state__icon mx-auto mb-2 size-8 text-slate-400" />
        <h2 className="empty-state__title text-sm font-semibold text-slate-900">
          {title}
        </h2>
        <p className="empty-state__hint mt-1 text-xs text-slate-500">
          {hint}
        </p>
        {empty ? (
          <button
            onClick={onUpload}
            className="toolbar-btn--primary mt-4 inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Icon name="upload" className="size-3.5" />
            Upload first creative
          </button>
        ) : null}
      </div>
    </div>
  );
}

