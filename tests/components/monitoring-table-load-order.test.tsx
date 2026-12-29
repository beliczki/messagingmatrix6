// The Monitoring page asks for its list first and for the matrix messages only
// once the list is there. The messages feed nothing but the preview thumbnails,
// and are megabytes: asked for together, they made the live list wait about
// 0.6 s longer (measured 2026-12-29).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import MonitoringTable from "@/app/(app)/monitoring/_components/MonitoringTable";
import { click, heldFetch, mount } from "./dom";

const FROM = "01/11/2026 00:00:00";
const TO = "30/11/2026 23:59:59";

const PAYLOAD = {
  periods: [{ periodFrom: FROM, periodTo: TO, rows: 1 }],
  selected: { from: FROM, to: FROM, periodFrom: FROM, periodTo: TO, periods: 1 },
  rows: [
    {
      id: 1,
      platform: "adform",
      product: "SZK",
      size: "300x250",
      pmmid: null,
      messageId: null,
      matchLevel: null,
      audienceKey: "aud",
      topicKey: "top",
      mcNumber: 332,
      mcVariant: "c",
      impressions: 100,
      clicks: 1,
      cost: 10,
      conversions: 0,
      ctr: 0.01,
      messageName: null,
      messageStatus: null,
    },
  ],
  mcTrend: [],
};

let server: ReturnType<typeof heldFetch>;
let qc: QueryClient;
beforeEach(() => {
  vi.useFakeTimers();
  server = heldFetch();
  vi.stubGlobal("fetch", server.fn);
  // jsdom has no layout, so no IntersectionObserver; a thumbnail waits for it
  // before it renders the ad, which this test does not need.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  qc = new QueryClient();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

const calls = (url: string) => server.calls.filter((c) => c.url === url);

function open() {
  return mount(
    <QueryClientProvider client={qc}>
      <MonitoringTable reloadToken={0} match="all" setMatch={() => {}} />
    </QueryClientProvider>,
  );
}

describe("Monitoring page load order", () => {
  it("asks for the messages only after the list has arrived", async () => {
    open();
    expect(calls("/api/monitoring")).toHaveLength(1);
    expect(calls("/api/messages")).toHaveLength(0);

    await calls("/api/monitoring")[0]!.respond(200, PAYLOAD);

    expect(document.querySelectorAll(".monitoring-row")).toHaveLength(1);
    expect(calls("/api/messages")).toHaveLength(1);
  });

  it("puts the thumbnail into a row already on screen once the messages arrive", async () => {
    const matched = { ...PAYLOAD.rows[0]!, messageId: 7, matchLevel: "exact" };
    open();
    await calls("/api/templates/folders")[0]!.respond(200, {
      templates: [{ name: "html", sizes: ["300x250"], defaultSize: "300x250", kind: "html" }],
    });
    await calls("/api/audiences")[0]!.respond(200, { audiences: [{ key: "aud", product: "SZK" }] });
    await calls("/api/monitoring")[0]!.respond(200, { ...PAYLOAD, rows: [matched] });
    expect(document.querySelectorAll(".monitoring-row")).toHaveLength(1);
    expect(document.querySelectorAll(".monitoring-row__preview")).toHaveLength(0);

    await calls("/api/messages")[0]!.respond(200, {
      messages: [{ id: 7, number: 332, variant: "c", template: "html", audience: "aud", topic: "top" }],
    });

    expect(document.querySelectorAll(".monitoring-row__preview")).toHaveLength(1);
  });

  it("does not call a linked row unmatched while its messages are still on the way", async () => {
    const matched = { ...PAYLOAD.rows[0]!, messageId: 7, matchLevel: "exact" };
    open();
    await calls("/api/templates/folders")[0]!.respond(200, {
      templates: [{ name: "html", sizes: ["300x250"], defaultSize: "300x250", kind: "html" }],
    });
    await calls("/api/audiences")[0]!.respond(200, { audiences: [{ key: "aud", product: "SZK" }] });
    await calls("/api/monitoring")[0]!.respond(200, { ...PAYLOAD, rows: [matched] });

    click(document.querySelector(".monitoring-row")!);
    expect(document.querySelector(".monitoring-detail")).not.toBeNull();
    expect(document.querySelector(".monitoring-detail .status-badge--unmatched")).toBeNull();
    expect(document.querySelector(".monitoring-detail__preview")!.textContent).toContain("Loading…");

    await calls("/api/messages")[0]!.respond(200, {
      messages: [{ id: 7, number: 332, variant: "c", template: "html", audience: "aud", topic: "top" }],
    });
    expect(document.querySelector(".monitoring-detail__preview .thumb-checker")).not.toBeNull();
    expect(document.querySelector(".monitoring-detail__preview")!.textContent).not.toContain("Loading…");
  });

  it("still calls an unlinked row unmatched, before the messages arrive too", async () => {
    open();
    await calls("/api/monitoring")[0]!.respond(200, PAYLOAD);
    click(document.querySelector(".monitoring-row")!);
    expect(document.querySelectorAll(".monitoring-detail .status-badge--unmatched")).toHaveLength(2);
  });
});
