// What the public share's filter offers when somebody clicks into it (Robi,
// 2026-11-29): the MCs in the share and the keyword-like values its items
// carry, each written as the token the query language reads, so picking one
// both filters and shows how to type it. Only values already in the snapshot
// and already searchable are offered.
//
// A count is what the grid shows after the pick, under the filter already
// typed (Robi, 2026-11-30, "Count with the filter"): the grid and the count
// use the same predicate, `shareFilterMatches`, so they cannot disagree —
// including where the language matches more than the value itself
// (`a:VAL_indamedia` also hits `VAL_indamedia-targeted`). An option that would
// leave nothing, or would not change what the grid shows, is not offered: a
// second MC after an MC (implicit AND) is the case that made this the rule.
import { parseSearchQuery, tokenize, type SearchFields } from "./search-query";

export type SuggestionKind = "mc" | "audience" | "topic" | "product" | "keyword";

export type SuggestionSource = {
  /** What the grid's filter reads for this item; null = the filter cannot see it. */
  fields: SearchFields | null;
  /** The raw values the item carries, by kind. An MC is its number and variant, `412a`. */
  facets: Array<{ kind: SuggestionKind; value: string | null | undefined }>;
};

export type FilterSuggestion = {
  kind: SuggestionKind;
  /** What goes into the filter, e.g. `mc:412a`, `a:HK_wlav`, `"baba full"`. */
  token: string;
  /** Items the grid would show after this pick, with the rest of the filter. */
  count: number;
};

export const SUGGESTION_KIND_LABEL: Record<SuggestionKind, string> = {
  mc: "MC",
  audience: "Audience",
  topic: "Topic",
  product: "Product",
  keyword: "Keyword",
};

const KIND_ORDER: SuggestionKind[] = ["mc", "audience", "topic", "product", "keyword"];

// A prefixed value is quoted only when it holds a space; free text also when
// it would read as something else: a prefix (`t:x` as a keyword) or the OR
// operator.
function tokenFor(kind: SuggestionKind, value: string): string {
  if (kind === "mc") return `mc:${value.toLowerCase()}`;
  const spaced = /\s/.test(value);
  if (kind === "audience") return spaced ? `a:"${value}"` : `a:${value}`;
  if (kind === "topic") return spaced ? `t:"${value}"` : `t:${value}`;
  const ambiguous = spaced || value.includes(":") || value.toUpperCase() === "OR";
  return ambiguous ? `"${value}"` : value;
}

/**
 * Which items the share grid keeps for a filter text. Blank text filters
 * nothing; otherwise an item the filter cannot read is not a match.
 */
export function shareFilterMatches(input: string): (fields: SearchFields | null) => boolean {
  if (input.trim() === "") return () => true;
  const matches = parseSearchQuery(input);
  return (fields) => fields !== null && matches(fields);
}

function shownCount(sources: SuggestionSource[], input: string): number {
  const keep = shareFilterMatches(input);
  let n = 0;
  for (const s of sources) if (keep(s.fields)) n++;
  return n;
}

// Where the word being typed starts: after the last space, or at an unclosed
// quote, so a half-typed phrase is one word.
function typedWordStart(input: string): number {
  const quotes = input.split('"').length - 1;
  if (quotes % 2 === 1) return input.lastIndexOf('"');
  return Math.max(input.lastIndexOf(" "), input.lastIndexOf("\t"), input.lastIndexOf("\n")) + 1;
}

/**
 * The options for what the filter holds now: the values the given items carry,
 * narrowed to the word being typed, minus the tokens already in the filter,
 * each counted as the grid would show it after the pick.
 */
export function filterSuggestions(sources: SuggestionSource[], input: string): FilterSuggestion[] {
  const present = new Set(tokenize(input).map((t) => t.toLowerCase()));
  const typed = input.slice(typedWordStart(input)).replace(/^"/, "").toLowerCase();

  const byToken = new Map<string, { kind: SuggestionKind; token: string; value: string }>();
  for (const s of sources) {
    for (const f of s.facets) {
      const value = (f.value ?? "").trim();
      // A double quote cannot be written inside a token of this language.
      if (value === "" || value.includes('"')) continue;
      const token = tokenFor(f.kind, value);
      const key = token.toLowerCase();
      if (byToken.has(key) || present.has(key)) continue;
      if (typed !== "" && !key.includes(typed)) continue;
      byToken.set(key, { kind: f.kind, token, value });
    }
  }

  // A pick replaces the word being typed, so "before" is the filter without it.
  const before = shownCount(sources, input.slice(0, typedWordStart(input)));
  const out: Array<FilterSuggestion & { value: string }> = [];
  for (const o of byToken.values()) {
    const count = shownCount(sources, insertSuggestion(input, o.token));
    if (count === 0 || count === before) continue;
    out.push({ ...o, count });
  }

  out.sort((a, b) => {
    const byKind = KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind);
    if (byKind !== 0) return byKind;
    // numeric: MC9 before MC41 before MC141.
    return a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: "base" });
  });
  return out.map(({ kind, token, count }) => ({ kind, token, count }));
}

/** The filter after picking a token: it replaces the word being typed, or follows the last finished one (AND). */
export function insertSuggestion(input: string, token: string): string {
  return `${input.slice(0, typedWordStart(input))}${token} `;
}
