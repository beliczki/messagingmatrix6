"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Icon } from "@/app/_icons/Icon";
import {
  SUGGESTION_KIND_LABEL,
  filterSuggestions,
  insertSuggestion,
  type FilterSuggestion,
  type SuggestionSource,
} from "@/lib/share-filter-suggestions";

// The share's filter input, offering what is worth filtering on (Robi,
// 2026-11-29): clicking into it lists the MCs and keyword values in this share
// as tokens of the query language, with how many items the grid would show
// after the pick, under the filter already typed (Robi, 2026-11-30); typing
// narrows the list to the word being typed; picking writes the token in. The
// filter text stays the one source of truth — a pick is an edit of it, so the
// grid and the URL follow a pick exactly as they follow typing.
//
// Enter picks only an option the arrow keys have highlighted, so a filter typed
// by hand is never rewritten by a key press.
export default function ShareFilterInput({
  value,
  onChange,
  sources,
}: {
  value: string;
  onChange: (next: string) => void;
  /** The items the grid holds before the text filter (size and comment filters applied). */
  sources: SuggestionSource[];
}) {
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // Counted only while the list is open: each option is a pass over the items.
  const visible = useMemo(
    () => (open ? filterSuggestions(sources, value) : []),
    [open, sources, value],
  );
  const showing = open && visible.length > 0;
  const activeIndex = active < visible.length ? active : -1;

  // A highlighted option always has the list rendered: every path that closes
  // the list (Escape, blur) or empties it also drops the highlight.
  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current!
      .querySelector(`[data-index="${activeIndex}"]`)!
      .scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function pick(s: FilterSuggestion) {
    onChange(insertSuggestion(value, s.token));
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActive(Math.min(activeIndex + 1, visible.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, -1));
    } else if (e.key === "Enter") {
      if (!showing || activeIndex < 0) return;
      e.preventDefault();
      pick(visible[activeIndex]!);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="share-gallery__search input-box relative min-w-[13rem] flex-1 sm:max-w-sm">
      <Icon
        name="filter"
        className="input-box__icon pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
      />
      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showing}
        aria-controls={listId}
        aria-activedescendant={showing && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        placeholder="Filter… mc:141c, keyword, OR …"
        title={'Free text searches every field in this share. Prefixes: mc: (MC#), a: (audience), t: (topic). AND implicit, OR explicit. Quote "two words" for phrases.'}
        className="w-full rounded-md border border-slate-200 bg-white py-2 pl-7 pr-7 text-sm focus:border-slate-500 focus:outline-none sm:py-1 sm:text-xs"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear filter"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <Icon name="close" className="size-3.5" />
        </button>
      ) : null}
      {showing ? (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Filter suggestions"
          // Keep the focus in the input while an option is clicked.
          onMouseDown={(e) => e.preventDefault()}
          className="share-gallery__suggestions absolute left-0 top-full z-50 mt-1 max-h-72 w-max min-w-full max-w-[90vw] overflow-auto rounded-md border border-slate-200 bg-white p-1 text-sm shadow-lg sm:max-w-lg sm:text-xs"
        >
          {visible.map((s, i) => (
            <Fragment key={s.token}>
              {i === 0 || visible[i - 1]!.kind !== s.kind ? (
                <div
                  role="presentation"
                  className="share-gallery__suggestion-group px-2 pb-0.5 pt-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400"
                >
                  {SUGGESTION_KIND_LABEL[s.kind]}
                </div>
              ) : null}
              <div
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={i === activeIndex}
                onClick={() => pick(s)}
                onMouseEnter={() => setActive(i)}
                className={clsx(
                  "share-gallery__suggestion flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-slate-700",
                  i === activeIndex && "share-gallery__suggestion--active bg-slate-100",
                )}
              >
                <span className="flex-1 truncate font-mono" title={s.token}>
                  {s.token}
                </span>
                <span className="share-gallery__suggestion-count text-[10px] text-slate-400">
                  {s.count}
                </span>
              </div>
            </Fragment>
          ))}
        </div>
      ) : null}
    </div>
  );
}
