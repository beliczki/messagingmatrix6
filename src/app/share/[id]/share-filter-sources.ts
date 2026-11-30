// What the share filter reads for each grid item, and the values it offers
// from it, keyed the way the grid keys its items (`m-`, `c-`, `a-`).
//
// Same query language as the Creative Library, over everything the snapshot
// carries. Built from the typed props rather than from the rendered items:
// the dialog's item type is a narrower view of the same rows and does not
// declare pmmid or the keyword columns, which are exactly the fields somebody
// filtering a share reaches for. A share holds keys rather than names for
// audience and topic — that is all a public viewer is given — so a:/t: match
// the key; the rest behaves identically, which is the point.
//
// Every item kind gets fields (Robi, 2026-11-30): assets joined shares in
// 6.124.0 without them, so any filter text hid every asset. A source's fields
// are required, so a kind left out here is a type error, not a hidden tile.
import type { SearchFields } from "@/lib/search-query";
import type { SuggestionSource } from "@/lib/share-filter-suggestions";
import type { SnapshotAsset, SnapshotCreative, SnapshotMessage } from "./ShareGallery";

const BLANK: Pick<SearchFields, "strategy" | "platform" | "createdDate" | "createdTime"> = {
  strategy: "",
  platform: "",
  createdDate: "",
  createdTime: "",
};

export function shareFilterSources(
  matrixItems: Array<{ messageId: number; size: string; message: SnapshotMessage }>,
  creatives: SnapshotCreative[],
  assets: SnapshotAsset[],
): Map<string, SuggestionSource> {
  const m = new Map<string, SuggestionSource>();
  for (const p of matrixItems) {
    const msg = p.message;
    m.set(`m-${p.messageId}-${p.size}`, {
      fields: {
        ...BLANK,
        audience: (msg.audience ?? "").toLowerCase(),
        topic: (msg.topic ?? "").toLowerCase(),
        mc: `mc${msg.number}${msg.variant ?? ""} ${msg.pmmid ?? ""}`.toLowerCase(),
        free: [
          msg.headline, msg.copy1, msg.copy2, msg.disclaimer, msg.cta,
          msg.flash, msg.landingUrl, msg.template, msg.status,
          msg.audience, msg.topic, msg.pmmid, p.size,
        ].join(" ").toLowerCase(),
      },
      facets: [
        { kind: "mc", value: `${msg.number}${msg.variant ?? ""}` },
        { kind: "audience", value: msg.audience },
        { kind: "topic", value: msg.topic },
      ],
    });
  }
  for (const c of creatives) {
    m.set(`c-${c.id}`, {
      fields: {
        ...BLANK,
        audience: "",
        topic: "",
        mc: c.mcNumber !== null ? `mc${c.mcNumber}${c.mcVariant ?? ""}` : "",
        // join writes an absent copyKeyword or headline (an older share) as
        // nothing.
        free: [
          c.fileName, c.brand, c.product, c.type, c.template,
          c.visualKeyword, c.copyKeyword, c.headline, c.comment, c.fileFormat,
          c.fileDimensions, c.driveFolderName,
        ].join(" ").toLowerCase(),
      },
      // The copy's key phrase sits beside the visual keyword; the headline has
      // a section of its own (Robi, 2026-11-30).
      facets: [
        { kind: "mc", value: c.mcNumber !== null ? `${c.mcNumber}${c.mcVariant ?? ""}` : null },
        { kind: "product", value: c.product },
        { kind: "keyword", value: c.visualKeyword },
        { kind: "keyword", value: c.copyKeyword },
        { kind: "headline", value: c.headline },
      ],
    });
  }
  // An asset is a delivered file with no card behind it: a creative's fields
  // without MC, template or delivery folder, which it does not have.
  for (const a of assets) {
    m.set(`a-${a.id}`, {
      fields: {
        ...BLANK,
        audience: "",
        topic: "",
        mc: "",
        free: [
          a.fileName, a.brand, a.product, a.type, a.visualKeyword,
          a.comment, a.fileFormat, a.fileDimensions,
        ].join(" ").toLowerCase(),
      },
      facets: [
        { kind: "product", value: a.product },
        { kind: "keyword", value: a.visualKeyword },
      ],
    });
  }
  return m;
}
