// The mc-export's columns that come straight from `creatives`: what
// scripts/gen-mc-export.ts writes for them, and what scripts/patch-mc-export.ts
// checks a sheet row against before it writes into it (a row that drifted from
// the DB is refused: writing updated_at would claim it is current).
import { releasedVersion } from "@/lib/parse-creative-filename";

export type ExportCreative = {
  mcNumber: number | null;
  mcVariant: string | null;
  brand: string | null;
  product: string | null;
  type: string | null;
  visualKeyword: string | null;
  copyKeyword: string | null;
  bannerVersion: string | null;
  fileName: string | null;
  fileFormat: string | null;
  fileDimensions: string | null;
  fileSize: string | null;
  driveFolderName: string | null;
};

/** The banner_version cell: the released version, the file name's `_nN`. */
export function exportBannerVersion(c: Pick<ExportCreative, "fileName">): string {
  const v = releasedVersion(c.fileName);
  return v === null ? "" : String(v);
}

// What each checked cell may read. One value, except banner_version: a sheet
// made before 2026-11-30 holds the hand-typed `banner_version` (blank on every
// upload since 2026-09), a later one the released version. A sheet holds one
// or the other, so both pass. matrix_status comes from messages and link is
// signed: neither is checked.
const CHECKED: Record<string, (c: ExportCreative) => string[]> = {
  mc: (c) => [c.mcNumber === null ? "" : `MC${c.mcNumber}${c.mcVariant ?? ""}`],
  mc_number: (c) => [c.mcNumber === null ? "" : String(c.mcNumber)],
  variant: (c) => [c.mcVariant ?? ""],
  product: (c) => [c.product ?? ""],
  brand: (c) => [c.brand ?? ""],
  type: (c) => [c.type ?? ""],
  visual_keyword: (c) => [c.visualKeyword ?? ""],
  copy_keyword: (c) => [c.copyKeyword ?? ""],
  banner_version: (c) => [c.bannerVersion ?? "", exportBannerVersion(c)],
  file_name: (c) => [c.fileName ?? ""],
  format: (c) => [c.fileFormat ?? ""],
  dimensions: (c) => [c.fileDimensions ?? ""],
  file_size: (c) => [c.fileSize ?? ""],
  drive_folder: (c) => [c.driveFolderName ?? ""],
};

/**
 * Where a sheet row's checked columns differ from the creative, one line each
 * (`header: tábla "x" ≠ DB "y"`). Columns the sheet does not have are skipped;
 * an empty cell reads as "".
 */
export function exportRowDrift(
  row: Map<string, string>,
  c: ExportCreative,
  sheetColumns: Map<string, string>,
): string[] {
  const out: string[] = [];
  for (const [header, accepted] of Object.entries(CHECKED)) {
    if (!sheetColumns.has(header)) continue;
    const sheetValue = row.get(header) ?? "";
    const values = [...new Set(accepted(c))];
    if (values.includes(sheetValue)) continue;
    out.push(`${header}: tábla "${sheetValue}" ≠ DB ${values.map((v) => `"${v}"`).join(" vagy ")}`);
  }
  return out;
}
