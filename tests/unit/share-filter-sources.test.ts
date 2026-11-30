// What the share filter reads for each grid item (Robi, 2026-11-30, "régi
// hibát is javítsuk"): assets joined shares in 6.124.0 but never got filter
// fields, so any filter text hid every asset. Every item kind is readable now.
import { describe, expect, it } from "vitest";
import { shareFilterSources } from "@/app/share/[id]/share-filter-sources";
import type {
  SnapshotAsset,
  SnapshotCreative,
  SnapshotMessage,
} from "@/app/share/[id]/ShareGallery";
import { parseSearchQuery } from "@/lib/search-query";
import { filterSuggestions, insertSuggestion } from "@/lib/share-filter-suggestions";

const message: SnapshotMessage = {
  id: 11,
  number: 412,
  variant: "a",
  template: "erste_banner",
  headline: "Pihenj",
  copy1: null,
  copy2: null,
  disclaimer: null,
  cta: "Tovább",
  flash: null,
  landingUrl: null,
  audience: "HK_wlav",
  topic: "HK_edukacio",
  pmmid: "PMM_412",
  status: "final",
  startDate: null,
  endDate: null,
};

const creative: SnapshotCreative = {
  id: 21,
  brand: "Erste",
  product: "SZA",
  type: "image",
  template: null,
  visualKeyword: "easypay_wizzair",
  copyKeyword: "15M Ft nagyobb terveidhez",
  headline: "Akár 15M Ft kölcsön nagyobb terveidhez is.",
  mcNumber: 413,
  mcVariant: "a",
  fileId: null,
  fileName: "erste_sza_mc413a.png",
  fileFormat: "png",
  fileDimensions: "300x250",
  comment: null,
};

const asset: SnapshotAsset = {
  id: 31,
  brand: "Erste",
  product: "SZK",
  type: "video",
  visualKeyword: "baba full",
  fileId: null,
  fileName: "erste_szk_logo.mp4",
  fileFormat: "mp4",
  fileDimensions: "1920x1080",
  comment: null,
};

const sources = shareFilterSources([{ messageId: 11, size: "300x250", message }], [creative], [asset]);

function shown(query: string) {
  const matches = parseSearchQuery(query);
  return [...sources].filter(([, s]) => matches(s.fields)).map(([key]) => key);
}

describe("shareFilterSources", () => {
  it("keys every item the way the grid does", () => {
    expect([...sources.keys()]).toEqual(["m-11-300x250", "c-21", "a-31"]);
  });

  it("lets the filter find an asset by what it carries", () => {
    expect(shown("SZK")).toEqual(["a-31"]);
    expect(shown('"baba full"')).toEqual(["a-31"]);
    expect(shown("logo")).toEqual(["a-31"]);
    expect(shown("mp4")).toEqual(["a-31"]);
  });

  it("keeps an asset out of what it does not carry, as any other item", () => {
    expect(shown("mc:412a")).toEqual(["m-11-300x250"]);
    expect(shown("mc:413a")).toEqual(["c-21"]);
    expect(shown("a:HK_wlav")).toEqual(["m-11-300x250"]);
    expect(shown("image")).toEqual(["c-21"]);
    // Something all three carry: the asset is no longer the one left out.
    expect(shown("erste")).toEqual(["m-11-300x250", "c-21", "a-31"]);
  });

  it("offers an asset's product and visual keyword", () => {
    const tokens = filterSuggestions([...sources.values()], "").map((s) => `${s.token} ${s.count}`);
    expect(tokens).toContain("SZK 1");
    expect(tokens).toContain('"baba full" 1');
  });

  // The copy's key phrase (Robi, 2026-11-30) sits beside the visual keyword:
  // the filter finds it and offers it in the same section.
  it("lets the filter find a creative by its copy keyword, and offers it as a keyword", () => {
    expect(shown('"nagyobb terveidhez"')).toEqual(["c-21"]);
    const offered = filterSuggestions([...sources.values()], "");
    expect(offered).toContainEqual({ kind: "keyword", token: '"15M Ft nagyobb terveidhez"', count: 1 });
  });

  // The creative's main line (Robi, 2026-11-30, D1) is found by the filter and
  // offered in a section of its own.
  it("lets the filter find a creative by its headline, and offers it as a headline", () => {
    expect(shown('"kölcsön nagyobb"')).toEqual(["c-21"]);
    const offered = filterSuggestions([...sources.values()], "");
    expect(offered).toContainEqual({
      kind: "headline",
      token: '"Akár 15M Ft kölcsön nagyobb terveidhez is."',
      count: 1,
    });
  });

  // A share made before copy_keyword and headline existed holds creatives
  // without the keys.
  it("reads a creative from an older snapshot without the copy keyword and the headline", () => {
    const { copyKeyword: _dropped, headline: _droppedToo, ...older } = creative;
    const old = shareFilterSources([], [older as SnapshotCreative, { ...creative, id: 22, product: "SZK" }], []);
    expect(old.get("c-21")!.fields.free).not.toContain("undefined");
    const offered = filterSuggestions([...old.values()], "");
    expect(offered.every((s) => s.token.replace(/"/g, "").trim() !== "")).toBe(true);
  });

  // The count beside an option is what the grid shows after picking it
  // (ShareGallery runs parseSearchQuery over these same fields).
  it("counts every option as the grid shows it after the pick", () => {
    const all = [...sources.values()];
    for (const input of ["", "SZ", "mc:412a OR ", "erste "]) {
      for (const s of filterSuggestions(all, input)) {
        expect([s.token, shown(insertSuggestion(input, s.token)).length]).toEqual([s.token, s.count]);
      }
    }
  });
});
