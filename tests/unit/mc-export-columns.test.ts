import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { readSheet } from "@/lib/xlsx-sheet-patch";
import { exportBannerVersion, exportRowDrift, type ExportCreative } from "@/lib/mc-export-columns";

// The mc-export's banner_version column changes source (2026-11-30): sheets
// made before hold the hand-typed `banner_version`, blank on every upload since
// 2026-09; gen-mc-export now writes the released version, the file name's _nN.
// patch-mc-export checks a row against the DB before it writes, so a sheet of
// either kind must pass, and any other value must not. Expected values are
// literals from the sheet XML below.

const N4 = "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png";
const N2 = "ERSTE_SZK_MC302_a_george_n2_300x250.png";

function creative(over: Partial<ExportCreative> = {}): ExportCreative {
  return {
    mcNumber: 332,
    mcVariant: "c",
    brand: "ERSTE",
    product: "SZK",
    type: "image",
    visualKeyword: null,
    copyKeyword: null,
    bannerVersion: null,
    fileName: N4,
    fileFormat: "image/png",
    fileDimensions: "1080x1080",
    fileSize: "1000",
    driveFolderName: null,
    ...over,
  };
}

const cell = (ref: string, v: string) => `<c r="${ref}" t="inlineStr"><is><t>${v}</t></is></c>`;
const row = (r: number, id: string, brand: string, banner: string) =>
  `<row r="${r}">${cell(`A${r}`, id)}${cell(`B${r}`, brand)}${banner === "" ? "" : cell(`C${r}`, banner)}</row>`;

// One "Creative export" sheet, inline strings, as a hand-made xlsx.
async function workbook(rows: string[]): Promise<Buffer> {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`);
  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Creative export" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  );
  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
  );
  zip.file(
    "xl/worksheets/sheet1.xml",
    `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>` +
      `<row r="1">${cell("A1", "creative_id")}${cell("B1", "brand")}${cell("C1", "banner_version")}</row>` +
      rows.join("") +
      `</sheetData></worksheet>`,
  );
  return zip.generateAsync({ type: "nodebuffer" });
}

async function driftOf(sheetRows: string[], c: ExportCreative): Promise<string[]> {
  const table = await readSheet(await workbook(sheetRows), "Creative export");
  return exportRowDrift(table.rows[0]!.values, c, table.columns);
}

describe("exportBannerVersion", () => {
  it("writes the file name's _nN, also where banner_version is empty", () => {
    expect(exportBannerVersion(creative())).toBe("4");
  });

  it("follows the file name where the typed value says it differently", () => {
    expect(exportBannerVersion(creative({ fileName: N2, bannerVersion: "02" }))).toBe("2");
  });
});

describe("exportRowDrift on a sheet row", () => {
  it("passes a sheet made before the change: the typed value, blank", async () => {
    expect(await driftOf([row(2, "1", "ERSTE", "")], creative())).toEqual([]);
  });

  it("passes a sheet made after the change: the released version", async () => {
    expect(await driftOf([row(2, "1", "ERSTE", "4")], creative())).toEqual([]);
  });

  it("passes either form where the typed value and the file name disagree", async () => {
    const c = creative({ fileName: N2, bannerVersion: "02" });
    expect(await driftOf([row(2, "1", "ERSTE", "02")], c)).toEqual([]);
    expect(await driftOf([row(2, "1", "ERSTE", "2")], c)).toEqual([]);
  });

  it("refuses any other version, naming both values it would accept", async () => {
    expect(await driftOf([row(2, "1", "ERSTE", "3")], creative())).toEqual([
      'banner_version: tábla "3" ≠ DB "" vagy "4"',
    ]);
  });

  it("still refuses a drifted single-valued column", async () => {
    expect(await driftOf([row(2, "1", "OTP", "4")], creative())).toEqual(['brand: tábla "OTP" ≠ DB "ERSTE"']);
  });
});
