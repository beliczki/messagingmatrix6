"use client";

import { useEffect, useState } from "react";
import MediaEntityDialog, {
  formatBytes,
  type UploadedFile,
} from "../_components/MediaEntityDialog";
import TabBtn from "../_components/TabBtn";
import { parseCreativeFilename, releasedVersion } from "@/lib/parse-creative-filename";
import { Icon } from "@/app/_icons/Icon";
import {
  driveFileUrl,
  driveFolderUrl,
  parseDriveFolderId,
} from "@/lib/drive-link";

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
  imageText?: string | null;
  imageDescription?: string | null;
  imageReadAt?: string | null;
  driveFolderId: string | null;
  driveFolderName: string | null;
  driveFileId: string | null;
  version: number;
  createdAt: string;
  archivedAt: string | null;
};

type Draft = {
  brand: string;
  product: string;
  type: string;
  template: string;
  visualKeyword: string;
  copyKeyword: string;
  headline: string;
  mcNumber: string;
  mcVariant: string;
  comment: string;
  driveFolderUrl: string;
};

function toDraft(c: Creative): Draft {
  return {
    brand: c.brand ?? "",
    product: c.product ?? "",
    type: c.type ?? "",
    template: c.template ?? "",
    visualKeyword: c.visualKeyword ?? "",
    copyKeyword: c.copyKeyword ?? "",
    headline: c.headline ?? "",
    mcNumber: c.mcNumber !== null ? String(c.mcNumber) : "",
    mcVariant: c.mcVariant ?? "",
    comment: c.comment ?? "",
    driveFolderUrl: driveFolderUrl(c.driveFolderId) ?? "",
  };
}

function diffPayload(snapshot: Creative, draft: Draft): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if ((snapshot.brand ?? "") !== draft.brand) out.brand = draft.brand || null;
  if ((snapshot.product ?? "") !== draft.product) out.product = draft.product || null;
  if ((snapshot.type ?? "") !== draft.type) out.type = draft.type || null;
  if ((snapshot.template ?? "") !== draft.template) out.template = draft.template || null;
  if ((snapshot.visualKeyword ?? "") !== draft.visualKeyword) {
    out.visualKeyword = draft.visualKeyword || null;
  }
  if ((snapshot.copyKeyword ?? "") !== draft.copyKeyword) {
    out.copyKeyword = draft.copyKeyword || null;
  }
  if ((snapshot.headline ?? "") !== draft.headline) out.headline = draft.headline || null;
  const snapMc = snapshot.mcNumber !== null ? String(snapshot.mcNumber) : "";
  if (snapMc !== draft.mcNumber) {
    out.mcNumber = draft.mcNumber ? Number(draft.mcNumber) : null;
  }
  if ((snapshot.mcVariant ?? "") !== draft.mcVariant) out.mcVariant = draft.mcVariant || null;
  if ((snapshot.comment ?? "") !== draft.comment) out.comment = draft.comment || null;
  // Compare ids, not text: the same folder pasted as /u/0/ or with ?usp=sharing
  // is not an edit, and re-saving it would drop the resolved file link.
  if (parseDriveFolderId(draft.driveFolderUrl) !== snapshot.driveFolderId) {
    out.driveFolderUrl = draft.driveFolderUrl;
  }
  return out;
}

// The file name's _nN token (the released version, REBUILD_SPEC §21), the one
// groupCreativeVersions orders the family by, so the labels read in order.
// Not bannerVersion: that is a hand-typed field and can say something else.
function versionLabel(c: Creative): string {
  return `n${parseCreativeFilename(c.fileName ?? "").version}`;
}

export default function CreativeDetailDialog({
  creative,
  creatives,
  versions,
  filesById,
  onJump,
  onClose,
}: {
  creative: Creative;
  creatives: Creative[];
  /** Version family (oldest → newest), the representative included as last. */
  versions?: Creative[];
  filesById: Map<string, UploadedFile>;
  onJump: (id: number) => void;
  onClose: () => void;
}) {
  // null = the representative (latest). Reset when group prev/next jumps to
  // another family — deliberately without remounting, so the autosave toggle
  // and split position survive navigation.
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  useEffect(() => {
    setSelectedVersionId(null);
  }, [creative.id]);
  // Naming first, like a placed card in the draft editor. Kept across
  // prev/next and version switches, as the autosave toggle is.
  const [tab, setTab] = useState<"naming" | "content">("naming");

  const current =
    (selectedVersionId !== null
      ? versions?.find((v) => v.id === selectedVersionId)
      : undefined) ?? creative;
  const file = current.fileId ? filesById.get(current.fileId) : undefined;

  const mcLabel =
    current.mcNumber !== null
      ? `MC${current.mcNumber}${current.mcVariant ?? ""}`
      : null;
  const fileInfoRows: Array<[string, string | null]> = [
    ["File", current.fileName],
    ["Format", current.fileFormat ?? file?.mimeType ?? null],
    ["Dimensions", current.fileDimensions ?? file?.dimensions ?? null],
    ["Size", current.fileSize ? formatBytes(Number(current.fileSize)) : null],
    ["Created", new Date(current.createdAt).toLocaleString()],
  ];
  if (current.archivedAt) {
    fileInfoRows.push(["Archived", new Date(current.archivedAt).toLocaleString()]);
  }
  const released = releasedVersion(current.fileName);

  return (
    <MediaEntityDialog<Creative, Draft>
      entity={current}
      entities={creatives}
      navId={creative.id}
      versionNav={
        // A single version shows too: the file name is no longer in the
        // title, so this is where the header says which version is open.
        versions && versions.length > 0
          ? {
              versions: versions.map((v) => ({
                id: v.id,
                label: versionLabel(v),
                title: v.fileName ?? undefined,
              })),
              currentId: current.id,
              onSelect: setSelectedVersionId,
            }
          : undefined
      }
      onJump={onJump}
      onClose={onClose}
      file={file}
      // The MC number and variant only, as in the draft editor; the file
      // name is in the File row below (Robi, 2026-11-27).
      title={mcLabel ?? current.fileName ?? "(no file)"}
      titleIsMcLabel={mcLabel !== null}
      endpoint="/api/creatives"
      queryKey="creatives"
      toDraft={toDraft}
      diffPayload={diffPayload}
      fileInfoRows={fileInfoRows}
      formTabs={
        <nav className="creative-detail__tabs tab-bar flex h-10 shrink-0 items-stretch border-b border-slate-100 bg-slate-50 px-2">
          <TabBtn active={tab === "naming"} onClick={() => setTab("naming")} icon={<Icon name="tag" className="size-3.5" />}>
            Naming
          </TabBtn>
          <TabBtn active={tab === "content"} onClick={() => setTab("content")} icon={<Icon name="file-text" className="size-3.5" />}>
            Content
          </TabBtn>
        </nav>
      }
      renderForm={(draft, setDraft) =>
        tab === "content" ? (
          <div className="form-grid grid grid-cols-2 gap-x-3 gap-y-2">
            <div className="col-span-2">
              <DraftField label="Headline">
                <input value={draft.headline} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} className={inputCls} />
              </DraftField>
            </div>
            <div className="col-span-2">
              <DraftField label="Visual keyword">
                <input value={draft.visualKeyword} onChange={(e) => setDraft({ ...draft, visualKeyword: e.target.value })} className={inputCls} />
              </DraftField>
            </div>
            <div className="col-span-2">
              <DraftField label="Copy keyword">
                <input value={draft.copyKeyword} onChange={(e) => setDraft({ ...draft, copyKeyword: e.target.value })} className={inputCls} />
              </DraftField>
            </div>
            <ImageReading creative={current} />
          </div>
        ) : (
          <div className="form-grid grid grid-cols-2 gap-x-3 gap-y-2">
            <DraftField label="Brand">
              <input value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} className={inputCls} />
            </DraftField>
            <DraftField label="Product">
              <input value={draft.product} onChange={(e) => setDraft({ ...draft, product: e.target.value })} className={inputCls} />
            </DraftField>
            <DraftField label="Type">
              <input value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })} className={inputCls} />
            </DraftField>
            <DraftField label="Released version">
              {/* The file name's _nN (REBUILD_SPEC §21), not the hand-typed
                  banner_version, which no upload has filled since 2026-09. */}
              <input
                disabled
                value={released === null ? "" : `n${released}`}
                title="From the file name's _nN. Not editable."
                className="creative-detail__released-version input-box w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-500 disabled:cursor-not-allowed"
              />
            </DraftField>
            <div className="col-span-2">
              <DraftField label="Template">
                <input value={draft.template} onChange={(e) => setDraft({ ...draft, template: e.target.value })} className={inputCls} />
              </DraftField>
            </div>
            <DraftField label="MC number">
              <input value={draft.mcNumber} onChange={(e) => setDraft({ ...draft, mcNumber: e.target.value })} className={inputCls} />
            </DraftField>
            <DraftField label="MC variant">
              <input value={draft.mcVariant} onChange={(e) => setDraft({ ...draft, mcVariant: e.target.value })} className={inputCls} />
            </DraftField>
            <div className="col-span-2">
              <DraftField label="Drive parent folder link">
                <input
                  value={draft.driveFolderUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, driveFolderUrl: e.target.value })
                  }
                  placeholder="https://drive.google.com/drive/folders/…"
                  className={
                    draft.driveFolderUrl.trim() !== "" &&
                    parseDriveFolderId(draft.driveFolderUrl) === null
                      ? `${inputCls} border-red-400`
                      : inputCls
                  }
                />
              </DraftField>
              <DriveLinks creative={current} />
            </div>
            <div className="col-span-2">
              <DraftField label="Comment">
                <textarea
                  value={draft.comment}
                  onChange={(e) => setDraft({ ...draft, comment: e.target.value })}
                  rows={3}
                  className={inputCls}
                />
              </DraftField>
            </div>
          </div>
        )
      }
    />
  );
}

/** What was read off the picture itself — the words on it, and a description.
 *  Read-only on purpose: it is a machine reading with a date on it, not a field
 *  to edit. What a person wants to add belongs in Comment, on Naming. */
function ImageReading({ creative }: { creative: Creative }) {
  if (!creative.imageText && !creative.imageDescription) return null;
  return (
    <div className="creative-detail__image-reading col-span-2 border-t border-slate-100 pt-3">
      <div className="mb-1 flex items-baseline gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
          A képről olvasva
        </span>
        {creative.imageReadAt ? (
          <span className="font-mono text-[10px] text-slate-400">
            {creative.imageReadAt.slice(0, 10)}
          </span>
        ) : null}
      </div>
      {creative.imageText ? (
        <pre className="creative-detail__image-text mb-2 whitespace-pre-wrap font-sans text-xs text-slate-700">
          {creative.imageText}
        </pre>
      ) : null}
      {creative.imageDescription ? (
        <p className="creative-detail__image-desc text-xs italic text-slate-500">
          {creative.imageDescription}
        </p>
      ) : null}
    </div>
  );
}

/** The file link is derived, never typed: it is looked up by listing the parent
 *  folder and matching the file name, so it is shown read-only next to the
 *  folder field — with the reason spelled out while it is missing. */
function DriveLinks({ creative }: { creative: Creative }) {
  const folder = driveFolderUrl(creative.driveFolderId);
  const fileHref = driveFileUrl(creative.driveFileId);
  if (!folder) return null;
  return (
    <div className="drive-links mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-500">
      <a
        href={folder}
        target="_blank"
        rel="noreferrer"
        className="drive-links__link inline-flex items-center gap-1 text-slate-600 underline hover:text-slate-900"
      >
        <Icon name="google-drive" className="size-3" />
        {creative.driveFolderName ?? "Open folder"}
      </a>
      {fileHref ? (
        <a
          href={fileHref}
          target="_blank"
          rel="noreferrer"
          className="drive-links__link text-slate-600 underline hover:text-slate-900"
        >
          Direct file ↗
        </a>
      ) : (
        <span className="drive-links__pending">
          Direct file link not resolved yet — run the Drive link health check.
        </span>
      )}
    </div>
  );
}

function DraftField({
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

const inputCls =
  "input-box w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-slate-500 focus:outline-none";
