// The creative dialog's form in two tabs, like the DCO editor's (Robi,
// 2026-11-30). Naming: Brand | Product, Type | Released version, Template,
// MC number | MC variant, Drive link, Comment. Content: Headline, Visual keyword, Copy
// keyword and what was read off the picture. The released version is the file
// name's _nN (REBUILD_SPEC §21), shown read-only: the hand-typed banner_version
// is empty on every upload since 2026-09.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CreativeDetailDialog from "@/app/(app)/creative-library/CreativeDetailDialog";
import { advance, body, click, heldFetch, mount, typeInto } from "./dom";

type Creative = Parameters<typeof CreativeDetailDialog>[0]["creative"];

const N4 = "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png";

function creative(over: Partial<Creative> = {}): Creative {
  return {
    id: 7,
    brand: "ERSTE",
    product: "SZK",
    type: "image",
    template: null,
    bannerVersion: null,
    visualKeyword: null,
    copyKeyword: null,
    headline: null,
    mcNumber: 332,
    mcVariant: "c",
    fileId: null,
    fileName: N4,
    fileFormat: "image/png",
    fileSize: null,
    fileDimensions: "1080x1080",
    comment: null,
    imageText: "ERSTE\n15M Ft nagyobb terveidhez",
    imageDescription: "Kosárlabdás zsákol egy szabadtéri pályán.",
    imageReadAt: "2026-11-30 12:48:54",
    driveFolderId: null,
    driveFolderName: null,
    driveFileId: null,
    version: 3,
    createdAt: "2026-11-26 23:33:11",
    archivedAt: null,
    ...over,
  };
}

let server: ReturnType<typeof heldFetch>;
let qc: QueryClient;
beforeEach(() => {
  vi.useFakeTimers();
  server = heldFetch();
  vi.stubGlobal("fetch", server.fn);
  qc = new QueryClient();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

function open(c: Creative) {
  return mount(
    <QueryClientProvider client={qc}>
      <CreativeDetailDialog
        creative={c}
        creatives={[c]}
        versions={[c]}
        filesById={new Map()}
        onJump={() => {}}
        onClose={() => {}}
      />
    </QueryClientProvider>,
  );
}

const tabs = () => [...document.querySelectorAll<HTMLButtonElement>(".creative-detail__tabs .tab-bar__tab")];
const tab = (name: string) => tabs().find((t) => t.textContent === name)!;
const fieldLabels = () => [...document.querySelectorAll(".form-field__label")].map((l) => l.textContent);
const field = (label: string) => {
  const l = [...document.querySelectorAll(".form-field__label")].find((x) => x.textContent === label)!;
  return l.parentElement!.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea")!;
};
const saves = () => server.calls.filter((c) => c.url.startsWith("/api/creatives/"));

describe("creative dialog tabs", () => {
  it("offers Naming and Content, and opens on Naming in Robi's field order", () => {
    open(creative());
    expect(tabs().map((t) => t.textContent)).toEqual(["Naming", "Content"]);
    expect(tab("Naming").classList.contains("tab-bar__tab--active")).toBe(true);
    expect(fieldLabels()).toEqual([
      "Brand",
      "Product",
      "Type",
      "Released version",
      "Template",
      "MC number",
      "MC variant",
      "Drive parent folder link",
      "Comment",
    ]);
    expect(document.querySelector(".creative-detail__image-reading")).toBeNull();
  });

  it("puts the Headline, the keywords and the reading on Content", () => {
    open(creative({ headline: "Akár 15M Ft kölcsön nagyobb terveidhez is." }));
    click(tab("Content"));
    expect(tab("Content").classList.contains("tab-bar__tab--active")).toBe(true);
    expect(fieldLabels()).toEqual(["Headline", "Visual keyword", "Copy keyword"]);
    expect(field("Headline").value).toBe("Akár 15M Ft kölcsön nagyobb terveidhez is.");
    const reading = document.querySelector(".creative-detail__image-reading")!;
    expect(reading.textContent).toContain("15M Ft nagyobb terveidhez");
    expect(reading.textContent).toContain("Kosárlabdás zsákol egy szabadtéri pályán.");
  });

  it("shows the released version from the file name, not editable, where banner_version is empty", () => {
    open(creative());
    const input = field("Released version") as HTMLInputElement;
    expect(input.value).toBe("n4");
    expect(input.disabled).toBe(true);
  });

  it("follows the file name where the typed banner_version says it differently", () => {
    open(creative({ fileName: "ERSTE_SZK_MC302_a_george_n2_300x250.png", bannerVersion: "02" }));
    expect((field("Released version") as HTMLInputElement).value).toBe("n2");
  });

  it("keeps an edit across tab switches and saves the edits of both tabs together", async () => {
    open(creative());
    click(tab("Content"));
    typeInto(field("Visual keyword"), "kosárlabdás zsákol");
    typeInto(field("Headline"), "Akár 15M Ft kölcsön");
    click(tab("Naming"));
    typeInto(field("Brand"), "ERSTE HU");
    click(tab("Content"));
    expect(field("Visual keyword").value).toBe("kosárlabdás zsákol");

    await advance(400);
    expect(saves()).toHaveLength(1);
    const sent = body(saves()[0]!);
    expect(sent).toMatchObject({
      visualKeyword: "kosárlabdás zsákol",
      headline: "Akár 15M Ft kölcsön",
      brand: "ERSTE HU",
    });
    expect(sent).not.toHaveProperty("bannerVersion");
  });
});
