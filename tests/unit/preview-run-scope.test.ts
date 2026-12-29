import { describe, it, expect } from "vitest";
import { previewRunScope } from "@/lib/preview-run-scope";

// The contract is the "N MC missing" count (GET /api/previews/status): it
// checks every templated message ROW and groups them by MC label. Card fan-out
// copies one MC into every audience column, so one MC is many rows, each with
// its own stored previews. Generate has to reach the rows the count counts.
function row(
  id: number,
  number: number,
  variant: string,
  template: string | null = "html",
) {
  return { id, number, variant, template };
}

describe("previewRunScope", () => {
  it("sends every audience copy of an MC in view, not only the tile's row", () => {
    const tileRow = row(1, 330, "a");
    const all = [tileRow, row(2, 330, "a"), row(3, 330, "a"), row(4, 331, "a")];
    expect(previewRunScope([tileRow], all)).toEqual({
      mcCount: 1,
      messageIds: [1, 2, 3],
    });
  });

  it("keeps variants apart", () => {
    const tileRow = row(1, 330, "a");
    const all = [tileRow, row(2, 330, "b"), row(3, 330, "a")];
    expect(previewRunScope([tileRow], all).messageIds).toEqual([1, 3]);
  });

  it("skips rows with no template: they have no sized render to shoot", () => {
    const tileRow = row(1, 330, "a");
    const all = [tileRow, row(2, 330, "a", null)];
    expect(previewRunScope([tileRow], all).messageIds).toEqual([1]);
  });

  it("counts MCs, not tiles: one MC shows one tile per size", () => {
    const tileRow = row(1, 330, "a");
    const other = row(5, 92, "b");
    const all = [tileRow, other, row(6, 92, "b")];
    expect(
      previewRunScope([tileRow, tileRow, tileRow, tileRow, other], all),
    ).toEqual({ mcCount: 2, messageIds: [1, 5, 6] });
  });

  it("an empty view sends nothing", () => {
    expect(previewRunScope([], [row(1, 330, "a")])).toEqual({
      mcCount: 0,
      messageIds: [],
    });
  });
});
