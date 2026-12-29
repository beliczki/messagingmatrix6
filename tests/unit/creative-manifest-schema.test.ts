import { describe, it, expect } from "vitest";
import { creativeManifestSchema } from "@/lib/creative-manifest";

// The manifest's form is the contract with the Codex delivery
// (src/lib/creative-manifest.md). Keywords, as Robi decided on 2026-11-30
// (replacing the 2026-11-23 "3–6 lowercase keywords"): one phrase on one line,
// written as on the creative — `visual_keyword` what the picture shows,
// `copy_keyword` the key phrase of the copy.

function group(over: Record<string, unknown> = {}) {
  return {
    mc: 101,
    variant: "c",
    image_text: "ERSTE\nSzemélyi kölcsön",
    image_description: "Szemüveges férfi laptoppal.",
    copy_keyword: "15M Ft nagyobb terveidhez",
    visual_keyword: "kosárlabdás zsákol",
    files: ["a_1080x1080.png"],
    ...over,
  };
}

function manifest(groups: unknown[], over: Record<string, unknown> = {}) {
  return { version: 1, client: "erste", source: "codex", groups, ...over };
}

const parse = (m: unknown) => creativeManifestSchema.safeParse(m);

describe("creativeManifestSchema", () => {
  it("accepts one phrase per keyword, as Robi's examples", () => {
    const r = parse(manifest([group()]));
    expect(r.success).toBe(true);
    expect(r.data!.groups[0]!.copy_keyword).toBe("15M Ft nagyobb terveidhez");
    expect(r.data!.groups[0]!.visual_keyword).toBe("kosárlabdás zsákol");
  });

  it("keeps a comma, a product name or an abbreviation inside the phrase", () => {
    const r = parse(
      manifest([
        group({ copy_keyword: "lakás, amit a tiédnek hívhatsz" }),
        group({ copy_keyword: "kamatmentes Munkáshitel", visual_keyword: "QR-kód ikonokkal", files: ["b_300x250.png"] }),
      ]),
    );
    expect(r.success).toBe(true);
    expect(r.data!.groups[0]!.copy_keyword).toBe("lakás, amit a tiédnek hívhatsz");
    expect(r.data!.groups[1]!.copy_keyword).toBe("kamatmentes Munkáshitel");
    expect(r.data!.groups[1]!.visual_keyword).toBe("QR-kód ikonokkal");
  });

  it("trims the spaces around the phrase", () => {
    const r = parse(manifest([group({ visual_keyword: "  kosárlabdás zsákol " })]));
    expect(r.success).toBe(true);
    expect(r.data!.groups[0]!.visual_keyword).toBe("kosárlabdás zsákol");
  });

  it("rejects a blank or a multi-line keyword", () => {
    expect(parse(manifest([group({ copy_keyword: "   " })])).success).toBe(false);
    expect(parse(manifest([group({ visual_keyword: "kosárlabdás\nzsákol" })])).success).toBe(false);
  });

  // Robi, 2026-12-29: the delivery also gives the headline, as it stands on the
  // creative. Not every creative has one, so the key may be left out.
  it("accepts a one-line headline, or none", () => {
    const r = parse(manifest([group({ headline: "Valósítsd meg nagyobb terveidet!" }), group({ files: ["b_300x250.png"] })]));
    expect(r.success).toBe(true);
    expect(r.data!.groups[0]!.headline).toBe("Valósítsd meg nagyobb terveidet!");
    expect(r.data!.groups[1]!.headline).toBeUndefined();
  });

  it("rejects a blank or a multi-line headline", () => {
    expect(parse(manifest([group({ headline: "  " })])).success).toBe(false);
    expect(parse(manifest([group({ headline: "Valósítsd meg\nnagyobb terveidet!" })])).success).toBe(false);
  });

  it("rejects a file listed in two groups", () => {
    expect(parse(manifest([group(), group({ variant: "d" })])).success).toBe(false);
  });

  it("rejects an empty file list, a blank text, a wrong version or a misspelt key", () => {
    expect(parse(manifest([group({ files: [] })])).success).toBe(false);
    expect(parse(manifest([group({ image_text: "  " })])).success).toBe(false);
    expect(parse(manifest([group()], { version: 2 })).success).toBe(false);
    expect(parse(manifest([group({ visual_keywords: "a, b, c" })])).success).toBe(false);
  });

  it("rejects a variant that is not one lowercase letter", () => {
    expect(parse(manifest([group({ variant: "C" })])).success).toBe(false);
    expect(parse(manifest([group({ variant: "cd" })])).success).toBe(false);
  });
});
