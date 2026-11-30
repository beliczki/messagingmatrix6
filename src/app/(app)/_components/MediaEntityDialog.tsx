"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/app/_icons/Icon";
import clsx from "clsx";
import ScaledMediaPreview, { parseDimensions } from "./ScaledMediaPreview";
import { usePersistent, type Codec } from "./usePersistent";
import ModalBackdrop from "./ModalBackdrop";
import { requireRow, useVersionedAutosave } from "./useVersionedAutosave";
import { ConflictBar, SaveIndicator } from "./SaveStatus";

type PreviewBg = "light" | "dark" | "checker";

const PREVIEW_BG_CODEC: Codec<PreviewBg> = {
  parse: (s) => (s === "light" || s === "dark" || s === "checker" ? s : "checker"),
  stringify: (v) => v,
};

export type MediaEntity = {
  id: number;
  version: number;
  archivedAt: string | null;
  fileId: string | null;
  fileName: string | null;
  fileFormat: string | null;
  fileSize: string | null;
  fileDimensions: string | null;
  createdAt: string;
};

export type UploadedFile = {
  id: string;
  filename: string;
  mimeType: string | null;
  sizeBytes: number | null;
  dimensions: string | null;
};

export type MediaEntityDialogProps<E extends MediaEntity, D extends Record<string, unknown>> = {
  /** The currently-open entity. */
  entity: E;
  /** The list the stepper navigates over (e.g. filtered visible rows). */
  entities: E[];
  /** Called when the stepper jumps to another entity id. */
  onJump: (id: number) => void;
  onClose: () => void;
  /** The uploaded_files row (optional — used for mime/dimensions fallback). */
  file: UploadedFile | undefined;
  /** Title rendered in the header (e.g. file name). */
  title: string;
  /** The title is an MC label (`MC130a`): set in mono, like the draft editor's. */
  titleIsMcLabel?: boolean;
  /** Optional subtitle / tag rendered next to the title. */
  subtitle?: string | null;
  /** Base API path, e.g. "/api/creatives" or "/api/assets". */
  endpoint: string;
  /** React Query key prefix to invalidate after writes. */
  queryKey: string;
  /** Convert an entity into draft state. */
  toDraft: (entity: E) => D;
  /** Compute the JSON patch payload from snapshot vs draft. Empty object = no-op. */
  diffPayload: (snapshot: E, draft: D) => Record<string, unknown>;
  /** Render the form contents for the data pane. */
  renderForm: (draft: D, setDraft: (d: D) => void) => ReactNode;
  /** Optional tab bar above the form, outside its scroll (the creative
   *  dialog's Naming / Content, like the draft editor's tabs). */
  formTabs?: ReactNode;
  /** Extra static metadata rows shown beneath the form. */
  fileInfoRows?: Array<[string, string | null]>;
  /**
   * Id used to locate this dialog within `entities` for prev/next nav. Needed
   * when `entity` is a version sibling that isn't in the grouped list itself
   * (defaults to entity.id).
   */
  navId?: number;
  /**
   * Optional version segments in the header (creative version families),
   * oldest → newest, like the draft editor's variant letters. `title` is the
   * tooltip (the file name), which tells two files of one version apart.
   */
  versionNav?: {
    versions: { id: number; label: string; title?: string }[];
    currentId: number;
    onSelect: (id: number) => void;
  };
};

export default function MediaEntityDialog<E extends MediaEntity, D extends Record<string, unknown>>({
  entity,
  entities,
  onJump,
  onClose,
  file,
  title,
  titleIsMcLabel,
  subtitle,
  endpoint,
  queryKey,
  toDraft,
  diffPayload,
  renderForm,
  formTabs,
  fileInfoRows,
  navId,
  versionNav,
}: MediaEntityDialogProps<E, D>) {
  const [autoSave, setAutoSave] = useState<boolean>(true);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [bg, setBg] = usePersistent<PreviewBg>(
    "mm6_media_dialog_preview_bg",
    "checker",
    PREVIEW_BG_CODEC,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<boolean>(false);

  const dims = parseDimensions(entity.fileDimensions ?? file?.dimensions ?? null);
  const wide = dims.landscape;

  const navIndex = useMemo(
    () => entities.findIndex((e) => e.id === (navId ?? entity.id)),
    [entities, navId, entity.id],
  );
  function navigatePrev() {
    if (navIndex > 0) onJump(entities[navIndex - 1].id);
  }
  function navigateNext() {
    if (navIndex >= 0 && navIndex < entities.length - 1) {
      onJump(entities[navIndex + 1].id);
    }
  }

  // Esc to close, ←/→ to step (when focus isn't in an input).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowLeft") navigatePrev();
      if (e.key === "ArrowRight") navigateNext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The edit buffer and its save. The rules (one save in flight, a 409 is
  // terminal, a response only for the row that sent it, re-seed only on
  // another row) are in useVersionedAutosave. The PATCH answers with the row
  // under the item key, e.g. { asset } for "assets".
  const qc = useQueryClient();
  const itemKey = queryKey.slice(0, -1);
  const editor = useVersionedAutosave<E, D>({
    rowKey: String(entity.id),
    row: entity,
    rules: { toDraft, diff: diffPayload },
    url: (r) => `${endpoint}/${requireRow(r).id}`,
    readSaved: (b) => {
      const saved = (b as Record<string, E | undefined>)[itemKey];
      if (saved === undefined) throw new Error(`${endpoint}: the response has no "${itemKey}"`);
      return saved;
    },
    onSaved: () => qc.invalidateQueries({ queryKey: [queryKey] }),
    autoSave,
  });
  const snapshot = requireRow(editor.committed);
  const { draft, setDraft, status: saveState, dirty: isDirty } = editor;

  const archive = useMutation({
    mutationFn: async () => {
      const r = await fetch(`${endpoint}/${snapshot.id}`, {
        method: "DELETE",
        credentials: "include",
        headers: { "If-Match": String(snapshot.version) },
      });
      if (!r.ok) throw new Error(await r.text());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [queryKey] });
      onClose();
    },
  });
  const restore = useMutation({
    mutationFn: async () => {
      const r = await fetch(`${endpoint}/${snapshot.id}/restore`, {
        method: "POST",
        credentials: "include",
        headers: {
          "If-Match": String(snapshot.version),
          "Content-Type": "application/json",
        },
        body: "{}",
      });
      if (!r.ok) throw new Error(await r.text());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [queryKey] });
      onClose();
    },
  });

  function startDrag(e: React.MouseEvent) {
    e.preventDefault();
    draggingRef.current = true;
    document.body.style.cursor = wide ? "row-resize" : "col-resize";
    document.body.style.userSelect = "none";
  }
  useEffect(() => {
    function onMove(ev: MouseEvent) {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      let pct: number;
      if (wide) {
        pct = ((ev.clientY - rect.top) / rect.height) * 100;
      } else {
        pct = ((rect.right - ev.clientX) / rect.width) * 100;
      }
      setSplitPercent(Math.max(20, Math.min(80, pct)));
    }
    function onUp() {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [wide]);

  const archived = entity.archivedAt !== null;
  return (
    <ModalBackdrop onClose={onClose} className="z-50 items-stretch">
      <div
        className={clsx(
          "media-entity-dialog modal m-auto flex h-[90vh] w-[90vw] max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl",
          wide && "media-entity-dialog--landscape",
        )}
      >
        <header className="media-entity-dialog__header modal__header flex shrink-0 items-center gap-3 border-b border-slate-100 px-4 py-3">
          <button
            onClick={navigatePrev}
            disabled={navIndex <= 0}
            aria-label="Previous"
            className="media-entity-dialog__nav-prev rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
          >
            <Icon name="chevron-left" className="size-4" />
          </button>
          {/* The row's state, before the title, as the draft editor's status
              dot sits before the MC label (Robi, 2026-11-27). */}
          <span
            className={clsx(
              "media-entity-dialog__status-dot status-dot size-2.5 shrink-0",
              archived ? "status-dot--inactive" : "status-dot--active",
            )}
            title={archived ? "Archived" : "Active"}
            aria-label={`Status: ${archived ? "archived" : "active"}`}
          />
          <div className="media-entity-dialog__title-block flex min-w-0 items-baseline gap-2">
            <span
              className={clsx(
                "media-entity-dialog__title truncate font-semibold text-slate-900",
                titleIsMcLabel
                  ? "media-entity-dialog__title--mc font-mono text-base"
                  : "text-sm",
              )}
              title={title}
            >
              {title}
            </span>
            {subtitle ? (
              <span className="media-entity-dialog__subtitle truncate text-xs text-slate-500">
                {subtitle}
              </span>
            ) : null}
          </div>
          <button
            onClick={navigateNext}
            disabled={navIndex < 0 || navIndex >= entities.length - 1}
            aria-label="Next"
            className="media-entity-dialog__nav-next rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
          >
            <Icon name="chevron-right" className="size-4" />
          </button>
          {entities.length > 0 ? (
            <span className="media-entity-dialog__nav-counter text-xs text-slate-500">
              {navIndex + 1}/{entities.length}
            </span>
          ) : null}
          {versionNav && versionNav.versions.length > 0 ? (
            <div
              className="media-entity-dialog__versions tab-bar tab-bar--segmented inline-flex rounded-md border border-slate-300 p-0.5"
              title="Versions of this file"
            >
              {versionNav.versions.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => versionNav.onSelect(v.id)}
                  title={v.title}
                  className={clsx(
                    "media-entity-dialog__version tab-bar__tab rounded px-2 py-0.5 text-xs font-medium transition",
                    v.id === versionNav.currentId
                      ? "tab-bar__tab--active bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
          ) : null}
          <SaveIndicator state={saveState} />

          <div className="media-entity-dialog__header-actions ml-auto flex items-center gap-2">
            {archived ? (
              <button
                onClick={() => restore.mutate()}
                disabled={restore.isPending}
                className="toolbar-btn flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                title="Restore from archive"
              >
                <Icon name="archive-restore" className="size-3.5" />
                Restore
              </button>
            ) : (
              <button
                onClick={() => archive.mutate()}
                disabled={archive.isPending}
                className="toolbar-btn flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                title="Archive"
              >
                <Icon name="archive" className="size-3.5" />
                Archive
              </button>
            )}
            <button
              onClick={() => setAutoSave((v) => !v)}
              className={clsx(
                "media-entity-dialog__autosave-toggle flex items-center gap-1 rounded border px-2 py-1 text-xs",
                autoSave
                  ? "media-entity-dialog__autosave-toggle--active border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
              )}
              title="Save changes automatically"
            >
              <span
                className={clsx(
                  "flex size-3.5 items-center justify-center rounded-sm border",
                  autoSave
                    ? "border-white bg-white text-slate-900"
                    : "border-slate-400",
                )}
              >
                {autoSave && <Icon name="check" className="size-2.5" bold />}
              </span>
              Autosave
            </button>
            {!autoSave && isDirty ? (
              <span className="media-entity-dialog__modified-tag text-xs text-amber-600">
                modified
              </span>
            ) : null}
            {!autoSave ? (
              <>
                <button
                  onClick={editor.save}
                  // In a conflict only Reload leaves it (REBUILD_SPEC §8.2).
                  disabled={!isDirty || saveState.kind === "saving" || saveState.kind === "conflict"}
                  className="toolbar-btn--primary rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Save
                </button>
                <button
                  onClick={editor.cancel}
                  disabled={!isDirty || saveState.kind === "saving" || saveState.kind === "conflict"}
                  className="toolbar-btn rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Cancel
                </button>
              </>
            ) : null}
            <button
              onClick={onClose}
              aria-label="Close"
              className="modal__close rounded p-1 text-slate-500 hover:bg-slate-100"
            >
              <Icon name="close" className="size-5" />
            </button>
          </div>
        </header>

        {saveState.kind === "conflict" ? (
          <ConflictBar
            subject="this item"
            onReload={() => {
              editor.reload();
              qc.invalidateQueries({ queryKey: [queryKey] });
            }}
          />
        ) : null}

        <div
          ref={containerRef}
          className={clsx(
            "media-entity-dialog__body flex flex-1 overflow-hidden",
            wide ? "flex-col" : "flex-row",
            archived && "row--archived",
          )}
        >
          <section
            className="media-entity-dialog__pane--form flex flex-col overflow-hidden bg-white"
            style={{
              order: wide ? 3 : 1,
              flexBasis: `${100 - splitPercent}%`,
              flexGrow: 0,
              flexShrink: 0,
            }}
          >
            {formTabs}
            <div className="media-entity-dialog__form-content flex-1 overflow-y-auto px-5 py-4">
              {renderForm(draft, setDraft)}
              {fileInfoRows && fileInfoRows.length > 0 ? (
                <FileInfoBlock rows={fileInfoRows} />
              ) : null}
            </div>
          </section>

          <div
            onMouseDown={startDrag}
            className={clsx(
              "divider-handle shrink-0 bg-slate-200 transition-colors hover:bg-slate-400",
              wide
                ? "divider-handle--horizontal h-1 w-full cursor-row-resize"
                : "divider-handle--vertical h-full w-1 cursor-col-resize",
            )}
            style={{ order: 2 }}
            title="Drag to resize"
          />

          <section
            className="media-entity-dialog__pane--preview flex flex-col overflow-hidden"
            style={{
              order: wide ? 1 : 3,
              flexBasis: `${splitPercent}%`,
              flexGrow: 0,
              flexShrink: 0,
            }}
          >
            <div className="media-entity-dialog__preview-toolbar flex h-10 shrink-0 items-center justify-end gap-1 border-b border-slate-200 bg-white px-3">
              <div className="bg-toggle flex overflow-hidden rounded border border-slate-300">
                <BgBtn active={bg === "light"} onClick={() => setBg("light")} title="Light background">
                  <Icon name="sun" className="size-3.5" />
                </BgBtn>
                <BgBtn active={bg === "checker"} onClick={() => setBg("checker")} title="Checker background">
                  <Icon name="grid" className="size-3.5" />
                </BgBtn>
                <BgBtn active={bg === "dark"} onClick={() => setBg("dark")} title="Dark background">
                  <Icon name="moon" className="size-3.5" />
                </BgBtn>
              </div>
            </div>
            <div
              className={clsx(
                "media-entity-dialog__preview-viewport flex flex-1 items-center justify-center overflow-hidden p-4",
                bg === "light" && "preview-viewport--light",
                bg === "dark" && "preview-viewport--dark",
                bg === "checker" && "preview-viewport--checker",
              )}
            >
              <ScaledMediaPreview
                fileId={entity.fileId}
                mimeType={file?.mimeType}
                alt={entity.fileName ?? ""}
                naturalW={dims.w}
                naturalH={dims.h}
              />
            </div>
          </section>
        </div>
      </div>
    </ModalBackdrop>
  );
}

function BgBtn({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={clsx(
        "bg-toggle__btn flex items-center justify-center px-1.5 py-1 transition-colors",
        active
          ? "bg-toggle__btn--active bg-slate-900 text-white"
          : "bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      {children}
    </button>
  );
}

function FileInfoBlock({ rows }: { rows: Array<[string, string | null]> }) {
  return (
    <dl className="media-entity-dialog__file-info mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-[11px]">
      {rows.map(([k, v]) => (
        <FileInfoRow key={k} label={k} value={v} />
      ))}
    </dl>
  );
}
function FileInfoRow({ label, value }: { label: string; value: string | null }) {
  return (
    <>
      <dt className="text-slate-500">{label}</dt>
      <dd className="truncate font-mono text-slate-700" title={value ?? ""}>
        {value ?? "—"}
      </dd>
    </>
  );
}

export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}
