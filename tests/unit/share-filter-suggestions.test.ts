// The share filter offers what is worth typing (Robi, 2026-11-29): the MCs in
// the share and the keyword-like values its items carry, each as the token the
// query language reads, with how many items it would leave. An option that
// keeps every item (or none) filters nothing and is not offered.
import { describe, expect, it } from "vitest";
import {
  filterSuggestions,
  insertSuggestion,
  suggestionsForInput,
  type FilterSuggestion,
  type SuggestionSource,
} from "@/lib/share-filter-suggestions";
import type { SearchFields } from "@/lib/search-query";

function fields(p: Partial<SearchFields>): SearchFields {
  return {
    audience: p.audience ?? "",
    topic: p.topic ?? "",
    strategy: "",
    platform: "",
    mc: p.mc ?? "",
    free: p.free ?? "",
    createdDate: "",
    createdTime: "",
  };
}

// A delivered creative, the way the share gallery describes it to the filter.
function creative(mc: string, product: string, keyword: string | null = null): SuggestionSource {
  return {
    fields: fields({
      mc: `mc${mc}`,
      free: `erste_${product}_mc${mc}.png erste ${product} image ${keyword ?? ""}`.toLowerCase(),
    }),
    facets: [
      { kind: "mc", value: mc },
      { kind: "product", value: product },
      { kind: "keyword", value: keyword },
    ],
  };
}

// A matrix card in one size.
function card(mc: string, audience: string, topic: string): SuggestionSource {
  return {
    fields: fields({
      mc: `mc${mc} pmm_${mc}`,
      audience: audience.toLowerCase(),
      topic: topic.toLowerCase(),
      free: `headline ${audience} ${topic}`.toLowerCase(),
    }),
    facets: [
      { kind: "mc", value: mc },
      { kind: "audience", value: audience },
      { kind: "topic", value: topic },
    ],
  };
}

function tokens(list: FilterSuggestion[]) {
  return list.map((s) => `${s.token} ${s.count}`);
}

describe("filterSuggestions", () => {
  it("offers each MC in the share with how many items it covers", () => {
    const share = [
      creative("412a", "SZA"),
      creative("412a", "SZA"),
      creative("412a", "SZA"),
      creative("413a", "SZA"),
      creative("413a", "SZA"),
    ];
    // SZA is on all five, so it would filter nothing.
    expect(tokens(filterSuggestions(share))).toEqual(["mc:412a 3", "mc:413a 2"]);
  });

  it("orders MCs by number, not as text", () => {
    const share = [creative("141c", "SZA"), creative("9a", "SZA"), creative("41a", "SZA")];
    expect(filterSuggestions(share).map((s) => s.token)).toEqual([
      "mc:9a",
      "mc:41a",
      "mc:141c",
    ]);
  });

  it("offers nothing that keeps every item: a one-MC share has no MC option", () => {
    const share = [creative("412a", "SZA"), creative("412a", "SZK")];
    expect(tokens(filterSuggestions(share))).toEqual(["SZA 1", "SZK 1"]);
  });

  it("offers audience and topic keys with their prefixes, in kind order", () => {
    const share = [
      card("101a", "HK_wlav", "HK_edukacio"),
      card("101a", "HK_wlav", "HK_edukacio"),
      card("102a", "SZK_wlfinance", "HK_gamertech"),
    ];
    expect(tokens(filterSuggestions(share))).toEqual([
      "mc:101a 2",
      "mc:102a 1",
      "a:HK_wlav 2",
      "a:SZK_wlfinance 1",
      "t:HK_edukacio 2",
      "t:HK_gamertech 1",
    ]);
  });

  it("counts what the grid would show: a key inside a longer key counts both", () => {
    const share = [
      card("1a", "VAL_indamedia", "T1"),
      card("2a", "VAL_indamedia-targeted", "T1"),
      card("3a", "HK_wlav", "T1"),
    ];
    const byToken = new Map(filterSuggestions(share).map((s) => [s.token, s.count]));
    expect(byToken.get("a:VAL_indamedia")).toBe(2);
    expect(byToken.get("a:VAL_indamedia-targeted")).toBe(1);
  });

  it("offers visual keywords as free text, quoted when they hold a space", () => {
    const share = [
      creative("1a", "SZA", "easypay_wizzair"),
      creative("1a", "SZA", "baba full"),
      creative("1a", "SZA", null),
    ];
    expect(tokens(filterSuggestions(share))).toEqual(['"baba full" 1', "easypay_wizzair 1"]);
  });

  it("collapses the same value written in different case into one option", () => {
    const share = [creative("1a", "SZA"), creative("2a", "sza"), creative("3a", "SZK")];
    const products = filterSuggestions(share).filter((s) => s.kind === "product");
    expect(tokens(products)).toEqual(["SZA 2", "SZK 1"]);
  });

  it("counts an item the filter cannot read towards the whole, never as a match", () => {
    // An asset: shown in the share, but no field the filter reads.
    const asset: SuggestionSource = { fields: null, facets: [] };
    const share = [creative("412a", "SZA"), creative("412a", "SZA"), asset];
    expect(tokens(filterSuggestions(share))).toEqual(["mc:412a 2", "SZA 2"]);
  });
});

describe("suggestionsForInput", () => {
  const all = filterSuggestions([
    card("412a", "HK_wlav", "T1"),
    card("413a", "VAL_adaptive", "T1"),
    creative("520b", "SZA", "easypay_wizzair"),
    creative("520b", "SZK", null),
  ]);

  it("shows every option while nothing is being typed", () => {
    expect(suggestionsForInput(all, "")).toEqual(all);
    expect(suggestionsForInput(all, "mc:999z ").map((s) => s.token)).toEqual(
      all.map((s) => s.token),
    );
  });

  it("narrows to the word being typed, in any case", () => {
    expect(suggestionsForInput(all, "41").map((s) => s.token)).toEqual(["mc:412a", "mc:413a"]);
    expect(suggestionsForInput(all, "mc:412a OR hk_").map((s) => s.token)).toEqual([
      "a:HK_wlav",
    ]);
    expect(suggestionsForInput(all, "WIZZ").map((s) => s.token)).toEqual(["easypay_wizzair"]);
  });

  it("leaves out what the filter already holds", () => {
    expect(suggestionsForInput(all, "mc:412a ").map((s) => s.token)).not.toContain("mc:412a");
    expect(suggestionsForInput(all, "MC:412A ").map((s) => s.token)).not.toContain("mc:412a");
  });
});

describe("insertSuggestion", () => {
  it("starts an empty filter with the token", () => {
    expect(insertSuggestion("", "mc:412a")).toBe("mc:412a ");
  });

  it("replaces the word being typed", () => {
    expect(insertSuggestion("41", "mc:412a")).toBe("mc:412a ");
    expect(insertSuggestion("mc:412a OR 41", "mc:413a")).toBe("mc:412a OR mc:413a ");
  });

  it("adds after a finished word, which the language reads as AND", () => {
    expect(insertSuggestion("mc:412a ", "a:HK_wlav")).toBe("mc:412a a:HK_wlav ");
  });

  it("replaces an unfinished quoted phrase as a whole", () => {
    expect(insertSuggestion('mc:1a "baba fu', '"baba full"')).toBe('mc:1a "baba full" ');
  });
});
