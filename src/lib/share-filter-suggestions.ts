// What the public share's filter offers when somebody clicks into it (Robi,
// 2026-11-29): the MCs in the share and the keyword-like values its items
// carry, each written as the token the query language reads, so picking one
// both filters and shows how to type it. Only values already in the snapshot
// and already searchable are offered.
//
// A count is answered by the grid's own predicate (parseSearchQuery over the
// same fields), so it is exactly how many items the grid would show with that
// token alone — including the cases where the language matches more than the
// value itself (`a:VAL_indamedia` also hits `VAL_indamedia-targeted`).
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
  /** Items the grid would show with this token alone. */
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

export function filterSuggestions(sources: SuggestionSource[]): FilterSuggestion[] {
  const byToken = new Map<string, { kind: SuggestionKind; token: string; value: string }>();
  for (const s of sources) {
    for (const f of s.facets) {
      const value = (f.value ?? "").trim();
      // A double quote cannot be written inside a token of this language.
      if (value === "" || value.includes('"')) continue;
      const token = tokenFor(f.kind, value);
      const key = token.toLowerCase();
      if (!byToken.has(key)) byToken.set(key, { kind: f.kind, token, value });
    }
  }

  const out: Array<FilterSuggestion & { value: string }> = [];
  for (const o of byToken.values()) {
    const matches = parseSearchQuery(o.token);
    let count = 0;
    for (const s of sources) if (s.fields && matches(s.fields)) count++;
    // One that keeps every item, or none, filters nothing.
    if (count === 0 || count === sources.length) continue;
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

// Where the word being typed starts: after the last space, or at an unclosed
// quote, so a half-typed phrase is one word.
function typedWordStart(input: string): number {
  const quotes = input.split('"').length - 1;
  if (quotes % 2 === 1) return input.lastIndexOf('"');
  return Math.max(input.lastIndexOf(" "), input.lastIndexOf("\t"), input.lastIndexOf("\n")) + 1;
}

/** The options for what the filter holds now: narrowed to the word being typed, minus tokens already in it. */
export function suggestionsForInput(
  all: FilterSuggestion[],
  input: string,
): FilterSuggestion[] {
  const present = new Set(tokenize(input).map((t) => t.toLowerCase()));
  const typed = input.slice(typedWordStart(input)).replace(/^"/, "").toLowerCase();
  return all.filter((s) => {
    const token = s.token.toLowerCase();
    if (present.has(token)) return false;
    return typed === "" || token.includes(typed);
  });
}

/** The filter after picking a token: it replaces the word being typed, or follows the last finished one (AND). */
export function insertSuggestion(input: string, token: string): string {
  return `${input.slice(0, typedWordStart(input))}${token} `;
}
