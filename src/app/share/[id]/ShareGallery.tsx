"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "@/app/_icons/Icon";
import { briefKey, type ShareBriefs } from "@/lib/share-briefs";
import clsx from "clsx";
import PublicMatrixPreview from "./PublicMatrixPreview";
import ImagePreviewToggle from "./ImagePreviewToggle";
import ThemeToggle from "@/app/_components/ThemeToggle";
import ShareActionsMenu from "./ShareActionsMenu";
import { bgClassFor, type PreviewBg } from "./preview-bg";
import { Masonry, aspectEstimate } from "../../(app)/_components/Masonry";
import type { SearchFields } from "@/lib/search-query";
import { shareFilterMatches, type SuggestionSource } from "@/lib/share-filter-suggestions";
import ShareFilterInput from "./ShareFilterInput";
import VideoThumb from "../../(app)/_components/VideoThumb";
import { Html5PackageFrame } from "../../(app)/_components/Html5PackageFrame";
import { creativeMediaKind } from "@/lib/creative-media-kind";
import { shareBundleName } from "@/lib/share-bundle-name";
import { serializeShareView, type ShareViewState } from "@/lib/share-view-params";
import { fetchMatrixDownload } from "./matrix-download";
import {
  DownloadMenu,
  BulkDownloadRows,
  ItemDownloadMenu,
  saveBlob,
  type BulkDownload,
} from "./DownloadMenu";
import {
  formatOfFilename,
  isConvertibleImage,
  withImageFormat,
  type ImageFormat,
} from "@/lib/image-formats";
import { isConvertibleVideo, withVideoFormat } from "@/lib/video-formats";
import ShareDetailDialog, {
  type DialogItem,
  type ShareCommentRow,
} from "./ShareDetailDialog";

export type SnapshotMessage = {
  id: number;
  number: number;
  variant: string;
  template: string | null;
  headline: string | null;
  copy1: string | null;
  copy2: string | null;
  disclaimer: string | null;
  cta: string | null;
  flash: string | null;
  landingUrl: string | null;
  audience: string;
  topic: string;
  pmmid: string | null;
  status: string | null;
  startDate: string | null;
  endDate: string | null;
  versionNo?: number | null;
  // Server passes through the full row; only the fields we render are typed.
  [extra: string]: unknown;
};

export type SnapshotMatrixItem = {
  messageId: number;
  size: string;
  /** Resolved server-side from messages[] for convenience. */
  message?: SnapshotMessage;
};

/** A library asset in the snapshot — a delivered file with no card behind it. */
export type SnapshotAsset = {
  id: number;
  brand: string | null;
  product: string | null;
  type: string | null;
  visualKeyword: string | null;
  fileId: string | null;
  fileName: string | null;
  fileFormat: string | null;
  fileDimensions: string | null;
  comment: string | null;
};

/** Live delivery folders by creative id, resolved at view time. */
export type LiveDriveFolders = Record<number, { id: string; name: string | null }>;

export type SnapshotCreative = {
  id: number;
  brand: string | null;
  product: string | null;
  type: string | null;
  template: string | null;
  visualKeyword: string | null;
  mcNumber: number | null;
  mcVariant: string | null;
  fileId: string | null;
  fileName: string | null;
  fileFormat: string | null;
  fileDimensions: string | null;
  comment: string | null;
  driveFolderId?: string | null;
  driveFolderName?: string | null;
  driveFileId?: string | null;
};

export type SnapshotFile = {
  id: string;
  filename: string;
  mimeType: string | null;
  sizeBytes: number | null;
  dimensions: string | null;
};

type ViewMode = "grid" | "list" | "masonry";

type Item = DialogItem & { size: string | null };

type Props = {
  shareId: string;
  clientName: string;
  /** Tenant cobranding logo, already gated on being non-empty. */
  cobrandLogoUrl: string | null;
  shareTitle: string | null;
  shareDescription: string | null;
  generatedAt: string | null;
  matrixItems: Array<{ messageId: number; size: string; message: SnapshotMessage }>;
  creatives: SnapshotCreative[];
  assets: SnapshotAsset[];
  /** Current delivery folders, keyed by creative id — see resolveDriveFolders. */
  liveDriveFolders?: LiveDriveFolders;
  files: SnapshotFile[];
  /** Brief decks behind the shared cards, resolved live (see share-briefs.ts). */
  briefs: ShareBriefs;
  /** The view the link asked for (see share-view-params.ts). */
  initialView: ShareViewState;
};

const AUTHOR_NAME_KEY = "mm6_share_author_name";

export default function ShareGallery({
  shareId,
  clientName,
  cobrandLogoUrl,
  shareTitle,
  shareDescription,
  generatedAt,
  matrixItems,
  creatives,
  assets,
  liveDriveFolders,
  files,
  briefs,
  initialView,
}: Props) {
  const filesById = useMemo(() => new Map(files.map((f) => [f.id, f])), [files]);

  const items: Item[] = useMemo(() => {
    const out: Item[] = [];
    for (const p of matrixItems) {
      out.push({
        kind: "matrix",
        key: `m-${p.messageId}-${p.size}`,
        itemKey: `matrix:${p.messageId}:${p.size}`,
        size: p.size,
        message: p.message,
      });
    }
    for (const c of creatives) {
      out.push({
        kind: "creative",
        key: `c-${c.id}`,
        itemKey: `creative:${c.id}`,
        size: c.fileDimensions,
        creative: c,
        file: c.fileId ? filesById.get(c.fileId) : undefined,
      });
    }
    // An asset shows the way a delivered creative file does (image, video,
    // HTML5 by mime), so it rides the creative rendering. Its keys are its own:
    // assets and creatives are separate tables, and asset 5 is not creative 5
    // for comments or history.
    for (const a of assets) {
      out.push({
        kind: "creative",
        key: `a-${a.id}`,
        itemKey: `asset:${a.id}`,
        size: a.fileDimensions,
        creative: { ...a, template: null, mcNumber: null, mcVariant: null },
        file: a.fileId ? filesById.get(a.fileId) : undefined,
      });
    }
    return out;
  }, [matrixItems, creatives, assets, filesById]);

  // Where these creatives are delivered, and which MCs sit in each folder —
  // with more than one folder in a share, "which one holds what" is the only
  // useful thing the list can say. The FOLDER is read live (resolveDriveFolders)
  // and falls back to the snapshot: a folder resolved after the share was
  // captured is still the way back to these files, so freezing it only ever
  // cost the reader a link. The MC labels stay snapshot — those are content.
  const driveFolders = useMemo(() => {
    const byId = new Map<string, { name: string; mcs: Set<string> }>();
    for (const c of creatives) {
      const live = liveDriveFolders?.[c.id];
      const folderId = live?.id ?? c.driveFolderId;
      if (!folderId) continue;
      const folderName = live?.name ?? c.driveFolderName;
      const entry = byId.get(folderId) ?? {
        name: folderName ?? "Delivery folder",
        mcs: new Set<string>(),
      };
      if (c.mcNumber !== null && c.mcNumber !== undefined) {
        entry.mcs.add(`MC${c.mcNumber}${c.mcVariant ?? ""}`);
      }
      byId.set(folderId, entry);
    }
    return [...byId].map(([id, v]) => ({
      id,
      name: v.name,
      mcs: [...v.mcs].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true }),
      ),
    }));
  }, [creatives, liveDriveFolders]);

  // The brief decks behind these cards. Grouped like the delivery folders and
  // for the same reason: one deck is a link, several raise the question of
  // which card came from where.
  const briefDecks = useMemo(() => {
    const byId = new Map<string, { url: string; mcs: Set<string> }>();
    const add = (
      number: number | null | undefined,
      variant: string | null | undefined,
    ) => {
      const key = briefKey(number, variant);
      if (!key) return;
      const brief = briefs[key];
      if (!brief) return;
      const entry = byId.get(brief.fileId) ?? {
        url: brief.url,
        mcs: new Set<string>(),
      };
      entry.mcs.add(key);
      byId.set(brief.fileId, entry);
    };
    for (const c of creatives) add(c.mcNumber, c.mcVariant);
    for (const p of matrixItems) add(p.message.number, p.message.variant);
    return [...byId].map(([id, v]) => ({
      id,
      url: v.url,
      mcs: [...v.mcs].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true }),
      ),
    }));
  }, [briefs, creatives, matrixItems]);

  // The image-preview switch swaps an MC's live render for its stored PNG — the
  // cards and the dialog swap nothing else. A creative is shown as it is: a
  // video or an HTML5 package has no stored picture to swap in. So without an
  // MC in the share the control would only offer a no-op.
  const canImagePreview = useMemo(
    () => items.some((it) => it.kind === "matrix"),
    [items],
  );

  const sizeOptions = useMemo(() => {
    const s = new Set<string>();
    for (const it of items) if (it.size) s.add(it.size);
    return [...s].sort((a, b) => {
      const aw = parseInt(a.split("x")[0] ?? "0", 10);
      const bw = parseInt(b.split("x")[0] ?? "0", 10);
      return aw - bw || a.localeCompare(b);
    });
  }, [items]);

  // The link's view is the starting state. A size the share does not hold is
  // dropped rather than kept as a filter that would empty the gallery.
  const [sizeFilter, setSizeFilter] = useState<Set<string>>(
    () => new Set(initialView.sizes.filter((sz) => sizeOptions.includes(sz))),
  );
  const [search, setSearch] = useState(initialView.q);
  const [commentedOnly, setCommentedOnly] = useState(initialView.commented);
  const [view, setView] = useState<ViewMode>(initialView.layout);
  // Image-preview mode: tiles show the stored preview PNG instead of rendering
  // the banner live in an iframe, and Download all bundles those PNGs. Same
  // toggle as the MC editor's "Image preview".
  const [imagePreview, setImagePreview] = useState(initialView.image);
  // The theme the address names: the link's, or the one the viewer switched
  // to here. null = no theme in the address, the viewer's own applies.
  const [linkTheme, setLinkTheme] = useState(initialView.theme);
  // Detail dialog — track by key so size-filter changes don't shift the open
  // item underneath the user. In the link too (`?open=`, user 2026-11-12), so
  // a copied address opens on the same preview; a key the share does not hold,
  // or one the link's own filters hide, simply leaves it closed (see below).
  const [detailKey, setDetailKey] = useState<string | null>(initialView.open);

  // Both the header toggle and the phone's Actions menu switch the theme by
  // the `.dark` class on <html> (useThemeSwitch); watching the class catches
  // either without threading a callback through both.
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() =>
      setLinkTheme(root.classList.contains("dark") ? "dark" : "light"),
    );
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  // Two-way: what the viewer changes is written back into the address, so a
  // copied link opens the same view. replaceState, not push — a filter typed
  // letter by letter is not a trail of pages to step back through.
  useEffect(() => {
    const query = serializeShareView({
      theme: linkTheme,
      layout: view,
      sizes: [...sizeFilter],
      q: search,
      commented: commentedOnly,
      image: imagePreview,
      open: detailKey,
    });
    const next = `${window.location.pathname}${query}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [linkTheme, view, sizeFilter, search, commentedOnly, imagePreview, detailKey]);
  // Card thumbs use a fixed checker background. The bg toggle lives in the
  // ShareDetailDialog header where the user is actually evaluating preview
  // backgrounds.
  const cardBg: PreviewBg = "checker";

  // Comments — fetched once on mount; refetch when a new comment is posted so
  // counts update across cards.
  const [comments, setComments] = useState<ShareCommentRow[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const fetchComments = useCallback(async () => {
    try {
      const r = await fetch(`/share/${shareId}/comments`);
      if (!r.ok) return;
      const data = (await r.json()) as { comments: ShareCommentRow[] };
      setComments(data.comments);
      setCommentsLoaded(true);
    } catch {
      // silently fail — share viewing should not block on comment fetch
    }
  }, [shareId]);
  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Stored preview PNGs for the snapshot's MCs, keyed "<messageId>|<size>".
  // Fetched on mount (not on toggle) so the Image preview button can carry its
  // count before anyone switches modes.
  const [previewByKey, setPreviewByKey] = useState<
    Map<string, { url: string; updatedAt: string }>
  >(new Map());
  useEffect(() => {
    let cancelled = false;
    fetch(`/share/${shareId}/previews`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((data: { previews: Array<{ messageId: number; size: string; url: string; updatedAt: string }> }) => {
        if (cancelled) return;
        setPreviewByKey(
          new Map(
            data.previews.map((p) => [
              `${p.messageId}|${p.size}`,
              { url: p.url, updatedAt: p.updatedAt },
            ]),
          ),
        );
      })
      .catch(() => {
        // No stored previews reachable — Image preview simply reports 0.
      });
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  // The image a tile shows (and Download all bundles) in image-preview mode.
  // null = this item has no stored image: an MC the preview generator has not
  // run on yet, or a non-image creative (video, binary).
  const imageSrcFor = useCallback(
    (it: Item): string | null => {
      if (it.kind === "creative") {
        const f = it.file;
        if (!f || !(f.mimeType?.startsWith("image/") ?? false)) return null;
        return `/share/${shareId}/file/${f.id}`;
      }
      if (!it.size) return null;
      const hit = previewByKey.get(`${it.message.id}|${it.size}`);
      if (!hit) return null;
      // The signed URL (?v= included) is built server-side in
      // /share/[id]/previews — the viewer has no session and no signing secret.
      return hit.url;
    },
    [previewByKey, shareId],
  );

  const commentCountByKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of comments) {
      map.set(c.itemKey, (map.get(c.itemKey) ?? 0) + 1);
    }
    return map;
  }, [comments]);

  // Same query language as the Creative Library, over everything the snapshot
  // carries. Built from the typed props rather than from the rendered items:
  // the dialog's item type is a narrower view of the same rows and does not
  // declare pmmid or the keyword columns, which are exactly the fields somebody
  // filtering a share reaches for. A share holds keys rather than names for
  // audience and topic — that is all a public viewer is given — so a:/t: match
  // the key; the rest behaves identically, which is the point.
  const searchFieldsByKey = useMemo(() => {
    const m = new Map<string, SearchFields>();
    const blank = {
      strategy: "",
      platform: "",
      createdDate: "",
      createdTime: "",
    };
    for (const p of matrixItems) {
      const msg = p.message;
      m.set(`m-${p.messageId}-${p.size}`, {
        ...blank,
        audience: (msg.audience ?? "").toLowerCase(),
        topic: (msg.topic ?? "").toLowerCase(),
        mc: `mc${msg.number}${msg.variant ?? ""} ${msg.pmmid ?? ""}`.toLowerCase(),
        free: [
          msg.headline, msg.copy1, msg.copy2, msg.disclaimer, msg.cta,
          msg.flash, msg.landingUrl, msg.template, msg.status,
          msg.audience, msg.topic, msg.pmmid, p.size,
        ].join(" ").toLowerCase(),
      });
    }
    for (const c of creatives) {
      m.set(`c-${c.id}`, {
        ...blank,
        audience: "",
        topic: "",
        mc: c.mcNumber !== null ? `mc${c.mcNumber}${c.mcVariant ?? ""}` : "",
        free: [
          c.fileName, c.brand, c.product, c.type, c.template,
          c.visualKeyword, c.comment, c.fileFormat, c.fileDimensions,
          c.driveFolderName,
        ].join(" ").toLowerCase(),
      });
    }
    return m;
  }, [matrixItems, creatives]);

  // What the filter reads for each item, and the values it offers from it when
  // clicked into: the MCs, audience/topic keys, products and visual keywords.
  // Facets are the same values searchFieldsByKey reads, so an option is never
  // for something the filter cannot find. An asset carries no fields the
  // filter reads (fields: null), so any filter text hides it.
  const filterSourceByKey = useMemo(() => {
    const m = new Map<string, SuggestionSource>();
    for (const p of matrixItems) {
      const msg = p.message;
      const key = `m-${p.messageId}-${p.size}`;
      m.set(key, {
        fields: searchFieldsByKey.get(key)!,
        facets: [
          { kind: "mc", value: `${msg.number}${msg.variant ?? ""}` },
          { kind: "audience", value: msg.audience },
          { kind: "topic", value: msg.topic },
        ],
      });
    }
    for (const c of creatives) {
      const key = `c-${c.id}`;
      m.set(key, {
        fields: searchFieldsByKey.get(key)!,
        facets: [
          { kind: "mc", value: c.mcNumber !== null ? `${c.mcNumber}${c.mcVariant ?? ""}` : null },
          { kind: "product", value: c.product },
          { kind: "keyword", value: c.visualKeyword },
        ],
      });
    }
    for (const a of assets) m.set(`a-${a.id}`, { fields: null, facets: [] });
    return m;
  }, [matrixItems, creatives, assets, searchFieldsByKey]);

  // The size and comment filters first: the text filter's options are counted
  // over what these leave (Robi, 2026-11-30), so a count is what the grid shows
  // after the pick.
  const narrowed = useMemo(() => {
    let out = items;
    if (sizeFilter.size > 0) {
      out = out.filter((it) => it.size !== null && sizeFilter.has(it.size));
    }
    if (commentedOnly) {
      out = out.filter((it) => (commentCountByKey.get(it.itemKey) ?? 0) > 0);
    }
    return out;
  }, [items, sizeFilter, commentedOnly, commentCountByKey]);

  const filterSources = useMemo(
    () => narrowed.map((it) => filterSourceByKey.get(it.key)!),
    [narrowed, filterSourceByKey],
  );

  const filtered = useMemo(() => {
    const keep = shareFilterMatches(search);
    return narrowed.filter((it) => keep(filterSourceByKey.get(it.key)!.fields));
  }, [narrowed, search, filterSourceByKey]);

  // Author name persisted across visits.
  const [authorName, setAuthorNameState] = useState("");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(AUTHOR_NAME_KEY);
      if (saved) setAuthorNameState(saved);
    } catch {}
  }, []);
  const setAuthorName = useCallback((name: string) => {
    setAuthorNameState(name);
    try {
      localStorage.setItem(AUTHOR_NAME_KEY, name);
    } catch {}
  }, []);

  const [zipping, setZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);

  // Items with a stored image — the Image preview toggle's count.
  const imageReady = useMemo(
    () => filtered.filter((it) => imageSrcFor(it) !== null),
    [filtered, imageSrcFor],
  );

  // Download all, per the menu row picked. "html": every MC as its HTML
  // package, every creative as its file. "image": every MC as its stored
  // preview (an MC without one is left out, and the row's count says so), every
  // creative as its file — converted when it is a raster picture, as it is
  // otherwise (a video has no other format to arrive in).
  const hasMatrix = filtered.some((it) => it.kind === "matrix");
  const imageCount = filtered.filter((it) =>
    it.kind === "matrix" ? imageSrcFor(it) !== null : it.file !== undefined,
  ).length;
  // What the format rows can act on: a picture to re-encode (an MC preview or
  // a raster creative), a video to turn into WebM. A share of videos has no
  // picture, so it gets no JPG / PNG / … rows that would only hand back the
  // videos unchanged.
  const pictureCount = filtered.filter((it) =>
    it.kind === "matrix"
      ? imageSrcFor(it) !== null
      : it.file !== undefined && isConvertibleImage(it.file.mimeType),
  ).length;
  const videoCount = filtered.filter(
    (it) => it.kind === "creative" && it.file !== undefined && isConvertibleVideo(it.file.mimeType),
  ).length;
  // What the original videos are, for "as Original PNG · MP4".
  const videoFormats = useMemo(() => {
    const exts = new Set<string>();
    for (const it of filtered) {
      if (it.kind !== "creative" || it.file === undefined) continue;
      const mime = it.file.mimeType;
      if (mime === null || !mime.startsWith("video/")) continue;
      const name = it.creative.fileName ?? it.file.filename;
      const dot = name.lastIndexOf(".");
      if (dot > 0) exts.add(name.slice(dot + 1).toUpperCase());
    }
    return [...exts];
  }, [filtered]);
  // The formats the original pictures are in, most common first: MC previews
  // are PNG, a creative is what its file name says (a share of PNGs can hold
  // one JPG). Null when one of them is in none of the four.
  const originalFormats = useMemo(() => {
    const counts = new Map<ImageFormat | null, number>();
    const add = (f: ImageFormat | null) => counts.set(f, (counts.get(f) ?? 0) + 1);
    for (const it of filtered) {
      if (it.kind === "matrix") {
        if (imageSrcFor(it) !== null) add("png");
      } else if (it.file && isConvertibleImage(it.file.mimeType)) {
        add(formatOfFilename(it.creative.fileName ?? it.file.filename));
      }
    }
    if (counts.has(null)) return null;
    return [...counts.entries()]
      .sort((x, y) => y[1] - x[1])
      .map(([f]) => f as ImageFormat);
  }, [filtered, imageSrcFor]);

  async function downloadAll(choice: BulkDownload) {
    if (zipping) return;
    setZipping(true);
    setZipProgress(0);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      let done = 0;
      for (const it of filtered) {
        try {
          if (it.kind === "matrix" && choice.mode === "html") {
            const { blob, filename } = await fetchMatrixDownload(shareId, it.message, it.size);
            if (blob) zip.file(filename, blob);
          } else {
            const entry = bulkEntry(it, choice, shareId, imageSrcFor(it));
            if (entry) {
              const r = await fetch(entry.url);
              if (r.ok) zip.file(entry.name, await r.blob());
            }
          }
        } catch {
          // skip the failing item; continue with the rest
        }
        done += 1;
        setZipProgress(Math.round((done / filtered.length) * 100));
      }
      saveBlob(
        await zip.generateAsync({ type: "blob" }),
        // What the zip holds, not what was asked for: a skipped item or two
        // files of one name (the later replaces the earlier) count once.
        shareBundleName(shareTitle, Object.keys(zip.files).length),
      );
    } finally {
      setZipping(false);
      setZipProgress(0);
    }
  }

  const detailIndex = useMemo(
    () => (detailKey ? filtered.findIndex((it) => it.key === detailKey) : -1),
    [detailKey, filtered],
  );
  const detailItem = detailIndex >= 0 ? filtered[detailIndex] : null;
  function openDetail(it: Item) {
    setDetailKey(it.key);
  }
  function jumpDetail(i: number) {
    const next = filtered[i];
    if (next) setDetailKey(next.key);
  }
  useEffect(() => {
    if (detailKey && detailIndex < 0) setDetailKey(null);
  }, [detailKey, detailIndex]);

  return (
    <>
      <header className="share-gallery__header sticky top-0 z-20 border-b border-slate-200 bg-white">
        {/* Row 1 — what this share IS: identity, plus the read-only facts
            about it (how many comments it has collected, when it was captured,
            where its delivery folders and brief decks live). */}
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div className="share-gallery__brand flex shrink-0 items-center gap-2">
            {/* Same pair the app sidebar uses — the dark mark is white, so it
                survives the themed header background. */}
            <img
              src="/mmatrix.svg"
              alt="Messaging Matrix"
              className="share-gallery__logo size-8 dark:hidden sm:size-6"
            />
            <img
              src="/mmatrix-dark.svg"
              alt=""
              aria-hidden
              className="share-gallery__logo share-gallery__logo--dark hidden size-8 dark:block sm:size-6"
            />
            {/* Cobranding reads as a lockup here, because the product mark is
                already in the row: MessagingMatrix × the client's own logo.
                Without a logo the client is named instead, as before. */}
            {cobrandLogoUrl ? (
              <>
                <span
                  aria-hidden
                  className="share-gallery__lockup-x text-sm font-medium text-slate-400"
                >
                  ×
                </span>
                <img
                  src={cobrandLogoUrl}
                  alt={clientName}
                  className="share-gallery__cobrand-logo h-[1.7rem] w-auto max-w-40 object-contain invert dark:invert-0"
                />
              </>
            ) : (
              <span className="share-gallery__client-name text-base font-semibold text-slate-900 sm:text-sm">
                {clientName}
              </span>
            )}
          </div>
          {/* On a phone the title gets its own line and its own size; the
              "/ Shared Creatives /" crumbs are chrome the small screen can do
              without. */}
          <div className="share-gallery__breadcrumb flex min-w-0 items-baseline gap-1.5 text-sm">
            <span className="hidden text-slate-400 sm:inline">/</span>
            <span className="hidden text-slate-500 sm:inline">Shared Creatives</span>
            <span className="hidden text-slate-400 sm:inline">/</span>
            <span
              className="truncate text-lg font-semibold text-slate-900 sm:text-sm"
              title={shareTitle ?? undefined}
            >
              {shareTitle ?? "Untitled share"}
            </span>
          </div>
          <div className="share-gallery__meta flex shrink-0 items-center gap-2 text-[11px] text-slate-500 sm:ml-auto">
            {commentsLoaded ? (
              <span className="inline-flex items-center gap-1">
                <Icon name="comment" className="size-3" />
                {comments.length} comment{comments.length === 1 ? "" : "s"}
              </span>
            ) : null}
            {commentsLoaded && generatedAt ? (
              <span className="text-slate-300">·</span>
            ) : null}
            {generatedAt ? <span>captured {generatedAt}</span> : null}
            {/* Narrow: the theme lives in the Actions menu. */}
            <span className="share-gallery__theme hidden sm:inline-flex">
              <ThemeToggle />
            </span>
            {/* Where the share's material lives is a fact about it, so it sits
                here, not with the controls. Narrow: both are in the Actions menu. */}
            {driveFolders.length > 0 || briefDecks.length > 0 ? (
              <span className="share-gallery__links hidden items-center gap-2 sm:inline-flex">
                <DriveFolderButton folders={driveFolders} />
                <BriefDeckButton decks={briefDecks} />
              </span>
            ) : null}
          </div>
        </div>
        {shareDescription ? (
          <div className="share-gallery__description mx-auto max-w-6xl truncate px-4 pb-1.5 text-[11px] text-slate-500">
            {shareDescription}
          </div>
        ) : null}
        {/* Row 2 — everything that changes what you see. What narrows the set
            sits left under the title; what changes how it is rendered or taken
            away sits right. */}
        <div className="share-gallery__controls mx-auto flex max-w-6xl flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-2">
          <ShareFilterInput value={search} onChange={setSearch} sources={filterSources} />
          <SizePill
            options={sizeOptions}
            counts={items}
            values={sizeFilter}
            onChange={setSizeFilter}
          />
          <button
            type="button"
            onClick={() => setCommentedOnly((v) => !v)}
            title={commentedOnly ? "Show all items" : "Show only commented items"}
            className={clsx(
              // Narrow: this lives in the Actions menu instead, with the rest
              // of the controls, rather than wrapping onto a line of its own.
              "commented-only-toggle hidden items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition sm:inline-flex sm:px-2 sm:py-1 sm:text-xs",
              commentedOnly
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
            )}
          >
            <Icon name="comment" className="size-3.5" />
            Commented only
          </button>
          <ShareActionsMenu
            className="share-gallery__control-menu ml-auto sm:hidden"
            view={view}
            setView={setView}
            imagePreview={imagePreview}
            setImagePreview={setImagePreview}
            commentedOnly={commentedOnly}
            setCommentedOnly={setCommentedOnly}
            canImagePreview={canImagePreview}
            imageReadyCount={imageReady.length}
            totalCount={filtered.length}
            hasMatrix={hasMatrix}
            originalFormats={originalFormats}
            imageCount={imageCount}
            pictureCount={pictureCount}
            videoCount={videoCount}
            videoFormats={videoFormats}
            zipping={zipping}
            zipProgress={zipProgress}
            onDownloadAll={(choice) => void downloadAll(choice)}
            driveFolders={driveFolders}
            briefDecks={briefDecks}
          />
          <div className="share-gallery__control-actions ml-auto hidden flex-wrap items-center gap-2 sm:flex">
            <ViewSwitcher view={view} setView={setView} />
            {canImagePreview ? (
              <ImagePreviewToggle
                on={imagePreview}
                onChange={setImagePreview}
                ready={imageReady.length}
                total={filtered.length}
              />
            ) : null}
<DownloadMenu
              className="share-gallery__download-all"
              label={zipping ? `Bundling… ${zipProgress}%` : `Download all (${filtered.length})`}
              busy={zipping}
              disabled={zipping || filtered.length === 0}
              iconClassName="size-3.5"
              triggerClassName="toolbar-btn--primary inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {(close) => (
                <BulkDownloadRows
                  hasMatrix={hasMatrix}
                  originalFormats={originalFormats}
                  imageCount={imageCount}
                  pictureCount={pictureCount}
                  videoCount={videoCount}
                  videoFormats={videoFormats}
                  onPick={(choice) => {
                    close();
                    void downloadAll(choice);
                  }}
                />
              )}
            </DownloadMenu>
          </div>
        </div>
      </header>

      <main className="share-gallery__main mx-auto max-w-6xl px-4 py-4">
        {items.length === 0 ? (
          <div className="empty-state mx-auto max-w-md rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm text-slate-500">This share is empty.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state mx-auto max-w-md rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm text-slate-500">
              {search.trim() !== ""
                ? `Nothing in this share matches “${search.trim()}”.`
                : "No items match the filters."}
            </p>
          </div>
        ) : view === "list" ? (
          <ul className="share-gallery__view share-gallery__view--list flex flex-col gap-2">
            {filtered.map((it) => (
              <li key={it.key}>
                <ItemRow
                  item={it}
                  shareId={shareId}
                  bg={cardBg}
                  commentCount={commentCountByKey.get(it.itemKey) ?? 0}
                  onOpen={() => openDetail(it)}
                  commentsLoaded={commentsLoaded}
                  imageMode={imagePreview}
                  imageSrc={imageSrcFor(it)}
                />
              </li>
            ))}
          </ul>
        ) : view === "grid" ? (
          <div className="share-gallery__view share-gallery__view--grid grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((it) => (
              <ItemCard
                key={it.key}
                item={it}
                shareId={shareId}
                bg={cardBg}
                commentCount={commentCountByKey.get(it.itemKey) ?? 0}
                onOpen={() => openDetail(it)}
                commentsLoaded={commentsLoaded}
                imageMode={imagePreview}
                imageSrc={imageSrcFor(it)}
              />
            ))}
          </div>
        ) : (
          /* Equal-width round-robin masonry — same component the Creative
             Library uses, so item N lands in column N % colCount and each
             column's items keep their natural heights. */
          <div className="share-gallery__view share-gallery__view--masonry">
            <Masonry
              items={filtered}
              itemKey={(it) => it.key}
              // Every item's shape is known before a single byte loads — an MC
              // from its banner size, a creative from its stored file
              // dimensions — so the packer can put each tile in the column that
              // is currently shortest instead of the next one in turn. Without
              // it the first columns ran several screens longer than the last.
              estimateHeight={(it, colWidth) => aspectEstimate(it.size, colWidth)}
              render={(it) => (
                <MasonryTile
                  item={it}
                  shareId={shareId}
                  bg={cardBg}
                  onOpen={() => openDetail(it)}
                  imageMode={imagePreview}
                  imageSrc={imageSrcFor(it)}
                />
              )}
            />
          </div>
        )}
      </main>

      {detailItem ? (
        <ShareDetailDialog
          shareId={shareId}
          item={detailItem}
          navItems={filtered}
          navIndex={detailIndex}
          onJump={jumpDetail}
          onClose={() => setDetailKey(null)}
          imageMode={imagePreview}
          setImageMode={setImagePreview}
          imageSrc={imageSrcFor(detailItem)}
          comments={comments}
          authorName={authorName}
          setAuthorName={setAuthorName}
          onCommentPosted={fetchComments}
          briefs={briefs}
        />
      ) : null}
    </>
  );
}

function ViewSwitcher({
  view,
  setView,
}: {
  view: ViewMode;
  setView: (v: ViewMode) => void;
}) {
  // Matches CreativeLibrary's LibraryViewSwitcher icon set + active style.
  const opts: Array<{ k: ViewMode; label: string; icon: React.ReactNode }> = [
    { k: "grid", label: "Grid", icon: <Icon name="grid-tiles" className="size-3.5" /> },
    { k: "list", label: "List", icon: <Icon name="list" className="size-3.5" /> },
    { k: "masonry", label: "Masonry", icon: <Icon name="columns" className="size-3.5" /> },
  ];
  return (
    <div className="toggle-group flex rounded-md border border-slate-200 bg-white p-0.5 text-xs">
      {opts.map((o) => (
        <button
          key={o.k}
          type="button"
          onClick={() => setView(o.k)}
          title={o.label}
          aria-label={o.label}
          className={clsx(
            "toggle-btn flex items-center justify-center gap-1 rounded px-2 py-1 transition",
            view === o.k
              ? "toggle-btn--active bg-slate-900 text-white"
              : "text-slate-700 hover:bg-slate-100",
          )}
        >
          {o.icon}
          <span className="hidden sm:inline">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// Checkbox-style toggle, same shape as the MC editor's "Image preview"
// (PreviewPane). The count is the point of the badge: it says how many of the
// items on screen actually have a stored PNG, so a mismatch with the Download
// all count is visible without switching modes. Amber when they disagree —
// same language the Creative Library uses for missing previews.
type DriveFolder = { id: string; name: string; mcs: string[] };

const driveFolderHref = (id: string) =>
  `https://drive.google.com/drive/folders/${id}`;

/** The delivery folder(s) behind the shared creatives, next to Download all —
 *  one folder is a plain link, several become a menu that says which MC lives
 *  where, because that is the question a second folder raises. */
function DriveFolderButton({ folders }: { folders: DriveFolder[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (folders.length === 0) return null;

  const btnCls =
    "share-gallery__drive-btn inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50";

  if (folders.length === 1) {
    const f = folders[0];
    return (
      <a
        href={driveFolderHref(f.id)}
        target="_blank"
        rel="noreferrer"
        title={`Open ${f.name} on Google Drive`}
        className={btnCls}
      >
        <Icon name="google-drive" className="size-3.5" />
        Drive
      </a>
    );
  }

  return (
    <div ref={ref} className="share-gallery__drive relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Open a delivery folder on Google Drive"
        className={btnCls}
      >
        <Icon name="google-drive" className="size-3.5" />
        Drive
        <span className="share-gallery__drive-count rounded-full bg-slate-100 px-1.5 text-[10px] font-medium text-slate-600">
          {folders.length}
        </span>
        <Icon name="chevron-down" className="size-3.5 text-slate-400" />
      </button>
      {open ? (
        <div className="share-gallery__drive-menu absolute right-0 top-full z-50 mt-1 w-72 overflow-hidden rounded-md border border-slate-200 bg-white p-1 shadow-lg">
          {folders.map((f) => (
            <a
              key={f.id}
              href={driveFolderHref(f.id)}
              target="_blank"
              rel="noreferrer"
              className="share-gallery__drive-menu-item flex flex-col gap-0.5 rounded px-2 py-1.5 hover:bg-slate-50"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                <Icon name="google-drive" className="size-3" />
                {f.name}
              </span>
              <span className="text-[10px] text-slate-500">
                {f.mcs.length > 0 ? f.mcs.join(" · ") : "no MC number on these files"}
              </span>
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** The brief deck(s) the shared cards came from, next to the Drive folders and
 *  built the same way — one deck is a plain link, several become a menu that
 *  says which card came from where. Deliberately short labels ("Drive",
 *  "Slides"): a reviewer reads them as a pair, and the icons carry the brand. */
function BriefDeckButton({
  decks,
}: {
  decks: { id: string; url: string; mcs: string[] }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (decks.length === 0) return null;

  const btnCls =
    "share-gallery__slides-btn inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50";

  if (decks.length === 1) {
    return (
      <a
        href={decks[0].url}
        target="_blank"
        rel="noreferrer"
        title="Open the brief deck on Google Slides"
        className={btnCls}
      >
        <Icon name="slides" className="size-3.5" />
        Slides
      </a>
    );
  }

  return (
    <div ref={ref} className="share-gallery__slides relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Open a brief deck on Google Slides"
        className={btnCls}
      >
        <Icon name="slides" className="size-3.5" />
        Slides
        <span className="share-gallery__slides-count rounded-full bg-slate-100 px-1.5 text-[10px] font-medium text-slate-600">
          {decks.length}
        </span>
        <Icon name="chevron-down" className="size-3.5 text-slate-400" />
      </button>
      {open ? (
        <div className="share-gallery__slides-menu absolute right-0 top-full z-50 mt-1 w-72 overflow-hidden rounded-md border border-slate-200 bg-white p-1 shadow-lg">
          {decks.map((d) => (
            <a
              key={d.id}
              href={d.url}
              target="_blank"
              rel="noreferrer"
              className="share-gallery__slides-menu-item flex flex-col gap-0.5 rounded px-2 py-1.5 hover:bg-slate-50"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                <Icon name="slides" className="size-3" />
                Brief deck
              </span>
              <span className="text-[10px] text-slate-500">
                {d.mcs.join(" · ")}
              </span>
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SizePill({
  options,
  counts,
  values,
  onChange,
}: {
  options: string[];
  counts: Item[];
  values: Set<string>;
  onChange: (s: Set<string>) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (options.length === 0) return null;
  return (
    <div ref={ref} className="multi-pill relative text-sm sm:text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="multi-pill__button flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:bg-slate-50 sm:px-2 sm:py-1"
      >
        <span>Size</span>
        {values.size > 0 ? (
          <span className="multi-pill__badge rounded-full bg-slate-900 px-1.5 text-[10px] font-medium text-white">
            {values.size}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="multi-pill__menu absolute left-0 top-full z-50 mt-1 max-h-72 w-56 overflow-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-lg">
          {options.map((opt) => {
            const checked = values.has(opt);
            const count = counts.filter((it) => it.size === opt).length;
            return (
              <label
                key={opt}
                className="multi-pill__option flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-slate-100"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    const next = new Set(values);
                    if (e.target.checked) next.add(opt);
                    else next.delete(opt);
                    onChange(next);
                  }}
                />
                <span className="flex-1 truncate font-mono">{opt}</span>
                <span className="text-[10px] text-slate-400">{count}</span>
              </label>
            );
          })}
          {values.size > 0 ? (
            <button
              type="button"
              onClick={() => onChange(new Set())}
              className="multi-pill__clear mt-1 w-full rounded px-2 py-1 text-left text-[11px] text-slate-500 hover:bg-slate-100"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// "300x250" → {w,h}. Serves both the size filter's ordering and the masonry
// height estimate; null when the string is not a WxH pair (or absent).
function parseDimensions(size: string | null): { w: number; h: number } | null {
  if (!size) return null;
  const m = size.match(/^(\d+)\s*x\s*(\d+)$/i);
  if (!m) return null;
  const w = parseInt(m[1]!, 10);
  const h = parseInt(m[2]!, 10);
  if (!w || !h) return null;
  return { w, h };
}

// Image-preview mode for an MC tile: the stored PNG, or an honest gap when the
// preview generator has not run on this MC yet. Never falls back to the live
// iframe — that would hide which MCs are missing an image, which is exactly
// what the toggle's count is there to show.
function StoredPreview({
  src,
  label,
  fill,
  size,
}: {
  src: string | null;
  label: string;
  /** true inside a fixed-size parent (card thumb, list row); false in masonry. */
  fill: boolean;
  size: string | null;
}) {
  if (!src) {
    const dims = parseDimensions(size);
    return (
      <div
        className="stored-preview stored-preview--missing flex size-full min-h-24 items-center justify-center p-2 text-center text-[10px] text-slate-400"
        // Hold the banner's shape so a missing image leaves the same gap the
        // picture would have, and the masonry columns stay as packed.
        style={!fill && dims ? { aspectRatio: `${dims.w} / ${dims.h}` } : undefined}
      >
        no preview image
      </div>
    );
  }
  const dims = parseDimensions(size);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={label}
      className={clsx("stored-preview block w-full", fill && "size-full object-contain")}
      // Reserve the banner's shape before the PNG loads. Without it every tile
      // is zero-height for a moment, the page collapses to nothing and a reader
      // who was scrolled down lands past the end of the gallery.
      style={!fill && dims ? { aspectRatio: `${dims.w} / ${dims.h}` } : undefined}
      loading="lazy"
    />
  );
}

/** Where one item's image-mode download comes from, and its name in the zip. */
function bulkEntry(
  it: Item,
  choice: BulkDownload,
  shareId: string,
  previewSrc: string | null,
): { url: string; name: string } | null {
  if (it.kind === "matrix") {
    if (choice.mode !== "image" || !previewSrc) return null;
    const base = `MC${it.message.number}${it.message.variant}-${it.size}`;
    return choice.as
      ? { url: withImageFormat(previewSrc, choice.as, choice.enc), name: `${base}.${choice.as}` }
      : { url: previewSrc, name: `${base}.png` };
  }
  if (!it.file) return null;
  const name = it.creative.fileName ?? it.file.filename;
  const url = `/share/${shareId}/file/${it.file.id}`;
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  if (choice.mode === "video" && isConvertibleVideo(it.file.mimeType)) {
    return { url: withVideoFormat(url, choice.as), name: `${base}.${choice.as}` };
  }
  if (choice.mode !== "image" || !choice.as || !isConvertibleImage(it.file.mimeType)) {
    return { url, name };
  }
  return { url: withImageFormat(url, choice.as, choice.enc), name: `${base}.${choice.as}` };
}

function labelFor(it: Item): string {
  if (it.kind === "matrix") {
    return `MC${it.message.number}${it.message.variant}`;
  }
  if (it.creative.mcNumber !== null && it.creative.mcNumber !== undefined) {
    return `MC${it.creative.mcNumber}${it.creative.mcVariant ?? ""}`;
  }
  return it.creative.fileName ?? "Creative";
}

function CommentBadge({
  count,
  loaded,
}: {
  count: number;
  loaded: boolean;
}) {
  if (!loaded || count === 0) return null;
  return (
    <span
      className="comment-badge inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
      title={`${count} comment${count === 1 ? "" : "s"}`}
    >
      <Icon name="comment" className="size-3" />
      {count}
    </span>
  );
}

function ItemCard({
  item,
  shareId,
  bg,
  commentCount,
  onOpen,
  commentsLoaded,
  imageMode,
  imageSrc,
}: {
  item: Item;
  shareId: string;
  bg: PreviewBg;
  commentCount: number;
  onOpen: () => void;
  commentsLoaded: boolean;
  imageMode: boolean;
  imageSrc: string | null;
}) {
  // Matches Creative Library's Card / MatrixIframeCard: uniform aspect-[4/3]
  // thumb so all grid tiles align; preview is letterboxed inside via the
  // fit-rect mode.
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="share-gallery__card creative-card cursor-pointer overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:border-slate-400 hover:shadow-md"
    >
      <div
        className={`share-gallery__card-thumb creative-card__thumb relative aspect-[4/3] ${bgClassFor(bg)}`}
      >
        {item.kind === "matrix" && imageMode ? (
          <StoredPreview
            src={imageSrc}
            label={labelFor(item)}
            fill
            size={item.size}
          />
        ) : item.kind === "matrix" && item.message.template && item.size ? (
          <PublicMatrixPreview
            shareId={shareId}
            messageId={item.message.id}
            size={item.size}
            templateName={item.message.template}
            mode="fit-rect"
          />
        ) : item.kind === "creative" ? (
          <CreativeMedia item={item} shareId={shareId} compact />
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-slate-400">
            no preview
          </div>
        )}
      </div>
      <div className="share-gallery__card-meta creative-card__meta flex items-center gap-2 px-3 py-2 text-xs">
        <span className="share-gallery__mc-id rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
          {labelFor(item)}
        </span>
        {item.size ? (
          <span className="share-gallery__size text-[11px] font-mono text-slate-500">
            {item.size}
          </span>
        ) : null}
        <div className="ml-auto flex items-center gap-1.5">
          <CommentBadge count={commentCount} loaded={commentsLoaded} />
          <ItemDownloadMenu item={item} shareId={shareId} previewSrc={imageSrc} />
        </div>
      </div>
    </div>
  );
}

function MasonryTile({
  item,
  shareId,
  bg,
  onOpen,
  imageMode,
  imageSrc,
}: {
  item: Item;
  shareId: string;
  bg: PreviewBg;
  onOpen: () => void;
  imageMode: boolean;
  imageSrc: string | null;
}) {
  // Matches Creative Library's MatrixIframeTile / ImageTile: bare preview,
  // no meta strip. Container takes full column width; height comes from the
  // item's natural aspect ratio (matrix iframe uses fill-width, images keep
  // their native dimensions).
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`share-gallery__masonry-tile media-tile group block w-full cursor-pointer overflow-hidden rounded-md transition hover:ring-2 hover:ring-slate-300 ${bgClassFor(bg)}`}
    >
      {item.kind === "matrix" && imageMode ? (
        <StoredPreview
          src={imageSrc}
          label={labelFor(item)}
          fill={false}
          size={item.size}
        />
      ) : item.kind === "matrix" && item.message.template && item.size ? (
        <PublicMatrixPreview
          shareId={shareId}
          messageId={item.message.id}
          size={item.size}
          templateName={item.message.template}
          mode="fill-width"
        />
      ) : item.kind === "creative" ? (
        <CreativeMedia item={item} shareId={shareId} />
      ) : null}
    </div>
  );
}

function ItemRow({
  item,
  shareId,
  bg,
  commentCount,
  onOpen,
  commentsLoaded,
  imageMode,
  imageSrc,
}: {
  item: Item;
  shareId: string;
  bg: PreviewBg;
  commentCount: number;
  onOpen: () => void;
  commentsLoaded: boolean;
  imageMode: boolean;
  imageSrc: string | null;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="share-gallery__row flex cursor-pointer items-center gap-3 rounded-md border border-slate-200 bg-white px-3 py-2 shadow-sm transition hover:border-slate-400 hover:shadow-md"
    >
      <div
        className={`share-gallery__row-thumb size-16 shrink-0 overflow-hidden rounded ${bgClassFor(bg)}`}
      >
        {item.kind === "matrix" && imageMode ? (
          <StoredPreview
            src={imageSrc}
            label={labelFor(item)}
            fill
            size={item.size}
          />
        ) : item.kind === "matrix" && item.message.template && item.size ? (
          <PublicMatrixPreview
            shareId={shareId}
            messageId={item.message.id}
            size={item.size}
            templateName={item.message.template}
            mode="fit-rect"
          />
        ) : item.kind === "creative" ? (
          <CreativeMedia item={item} shareId={shareId} compact />
        ) : null}
      </div>
      <div className="share-gallery__row-meta min-w-0 flex-1 text-sm">
        <div className="flex items-baseline gap-2">
          <span className="share-gallery__mc-id rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            {labelFor(item)}
          </span>
          {item.size ? (
            <span className="share-gallery__size text-[11px] font-mono text-slate-500">
              {item.size}
            </span>
          ) : null}
          <span className="truncate text-xs text-slate-700">
            {item.kind === "matrix"
              ? (item.message.headline ?? "")
              : (item.creative.fileName ?? "")}
          </span>
        </div>
      </div>
      <CommentBadge count={commentCount} loaded={commentsLoaded} />
      <ItemDownloadMenu item={item} shareId={shareId} previewSrc={imageSrc} />
    </div>
  );
}

function CreativeMedia({
  item,
  shareId,
  compact = false,
}: {
  item: Extract<Item, { kind: "creative" }>;
  shareId: string;
  compact?: boolean;
}) {
  const file = item.file;
  if (!file) {
    return (
      <div className="flex h-32 items-center justify-center text-xs text-slate-400">
        no file
      </div>
    );
  }
  const kind = creativeMediaKind(file.mimeType, item.creative.fileName);
  const isImage = kind === "image";
  const isVideo = kind === "video";
  // 800px is the largest thumbnail tier the public file proxy serves (see
  // ALLOWED_THUMB_WIDTHS); use it for non-compact tiles so retina displays
  // don't render a soft 400px upscale. Compact = list-view 64px thumb.
  const thumbSrc = `/share/${shareId}/file/${file.id}?thumb=${compact ? 200 : 800}`;
  if (kind === "html5") {
    // Live in the grid, like a DCO tile; the list's small thumb is its poster.
    return compact ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={thumbSrc}
        alt={item.creative.fileName ?? file.filename}
        className="size-full object-contain"
        loading="lazy"
      />
    ) : (
      <Html5PackageFrame
        src={`/share/${shareId}/pkg/${file.id}/index.html`}
        size={file.dimensions}
        mode="fill-width"
        title={item.creative.fileName ?? file.filename}
      />
    );
  }
  if (isImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={thumbSrc}
        alt={item.creative.fileName ?? file.filename}
        className={clsx("block w-full", compact && "size-full object-contain")}
        loading="lazy"
      />
    );
  }
  if (isVideo) {
    // Poster + hover scrub, the same treatment the signed-in library gives a
    // video. A <video preload="metadata"> per tile had to pull the clip down
    // before it could paint a frame, and on this page it also counted as a
    // download every time somebody merely looked at the gallery.
    return (
      <VideoThumb
        fileId={file.id}
        shareId={shareId}
        alt={item.creative.fileName ?? file.filename}
        wrapperClassName={compact ? "size-full" : undefined}
        imgClassName={clsx("block w-full", compact && "size-full object-contain")}
        width={compact ? 200 : 400}
        scrub={!compact}
        compact={compact}
      />
    );
  }
  return (
    <div className="flex h-32 items-center justify-center text-xs text-slate-400">
      {file.mimeType ?? "binary"}
    </div>
  );
}
