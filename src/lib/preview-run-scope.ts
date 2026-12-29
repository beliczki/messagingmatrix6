type ScopeRow = {
  id: number;
  number: number;
  variant: string;
  template: string | null;
};

/**
 * Which message rows the Creative Library's "Generate previews" run sends for
 * the MCs in the current view.
 *
 * A preview is stored per message ROW, and one MC is many rows: card fan-out
 * copies it into every audience column. The library shows one tile per MC and
 * size, built from the first row it meets, so sending only that row left every
 * other copy stale. The "missing" count checks all of them, grouped by MC, so
 * those MCs stayed on the list however often Generate ran. Every templated row
 * of each MC in view goes instead; the server skips the ones already fresh.
 */
export function previewRunScope(
  inView: ScopeRow[],
  all: ScopeRow[],
): { mcCount: number; messageIds: number[] } {
  const key = (m: ScopeRow) => `${m.number}|${m.variant}`;
  const mcs = new Set(inView.map(key));
  return {
    mcCount: mcs.size,
    messageIds: all.filter((m) => m.template && mcs.has(key(m))).map((m) => m.id),
  };
}
