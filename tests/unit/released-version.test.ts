import { describe, expect, it } from "vitest";
import { releasedVersion } from "@/lib/parse-creative-filename";

// The released version is the file name's _nN (REBUILD_SPEC §21: the PMMID's
// -n_), the token the dialog header's version segments already show. Not the
// hand-typed banner_version, which no upload has filled since 2026-09.
describe("releasedVersion", () => {
  it("reads _nN from the file name", () => {
    expect(releasedVersion("ERSTE_SZK_MC332_c_15M_n4_1080x1080.png")).toBe(4);
    expect(releasedVersion("ERSTE_SZK_MC130_a_fuggoagy_videoAndColor_n6_1080x1080.mp4")).toBe(6);
  });

  it("is 1 for a file name without _nN, like the header's single segment", () => {
    expect(releasedVersion("ERSTE_SZK_MC130_a_fuggoagy_1080x1080.mp4")).toBe(1);
  });

  it("has none without a file name", () => {
    expect(releasedVersion(null)).toBeNull();
  });
});
