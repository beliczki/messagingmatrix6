// The share filter as a combobox (Robi, 2026-11-29): clicking into it lists
// what is worth filtering on, typing narrows the list, and picking an option
// writes its token into the filter — the same text a person could have typed,
// so the grid and the URL follow it the way they follow typing.
import { useState } from "react";
import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import ShareFilterInput from "@/app/share/[id]/ShareFilterInput";
import type { SuggestionSource } from "@/lib/share-filter-suggestions";
import { emptySearchFields } from "@/lib/search-query";
import { click, mount, typeInto } from "./dom";

function item(
  mc: string,
  audience: string,
  keyword: string | null = null,
  headline: string | null = null,
): SuggestionSource {
  return {
    fields: {
      ...emptySearchFields(),
      mc: `mc${mc}`,
      audience: audience.toLowerCase(),
      free: [keyword, headline].join(" ").toLowerCase(),
    },
    facets: [
      { kind: "mc", value: mc },
      { kind: "audience", value: audience },
      { kind: "keyword", value: keyword },
      { kind: "headline", value: headline },
    ],
  };
}

const SOURCES = [
  item("412a", "HK_wlav"),
  item("412a", "VAL_adaptive"),
  item("413a", "HK_wlav", "easypay_wizzair"),
  item("520b", "VAL_adaptive"),
];

function Harness({ initial = "", sources = SOURCES }: { initial?: string; sources?: SuggestionSource[] }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <ShareFilterInput value={value} onChange={setValue} sources={sources} />
      <output data-testid="value">{value}</output>
    </>
  );
}

let view: ReturnType<typeof mount> | null = null;
afterEach(() => {
  view?.unmount();
  view = null;
});

function setup(props: Parameters<typeof Harness>[0] = {}) {
  view = mount(<Harness {...props} />);
  const input = view.container.querySelector("input")!;
  return {
    input,
    value: () => view!.container.querySelector('[data-testid="value"]')!.textContent,
    listbox: () => view!.container.querySelector('[role="listbox"]'),
    options: () =>
      [...view!.container.querySelectorAll('[role="option"]')].map((o) => o.textContent),
    groups: () =>
      [...view!.container.querySelectorAll(".share-gallery__suggestion-group")].map(
        (g) => g.textContent,
      ),
    key: (key: string) =>
      act(() => {
        input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      }),
  };
}

describe("ShareFilterInput", () => {
  it("lists the options with their counts, by kind, when clicked into", () => {
    const t = setup();
    expect(t.listbox()).toBeNull();
    act(() => t.input.focus());
    expect(t.input.getAttribute("aria-expanded")).toBe("true");
    // Visual keywords and copy key phrases share one section (Robi, 2026-11-30).
    expect(t.groups()).toEqual(["MC", "Audience", "Keyword & Keyphrase"]);
    expect(t.options()).toEqual([
      "mc:412a2",
      "mc:413a1",
      "mc:520b1",
      "a:HK_wlav2",
      "a:VAL_adaptive2",
      "easypay_wizzair1",
    ]);
  });

  // A creative's main line (Robi, 2026-11-30, D1) has its own section, after
  // the visual keywords and the copy's key phrases.
  it("lists the headlines in their own section, after the keywords", () => {
    const t = setup({
      sources: [item("413a", "HK_wlav", "kosárlabdás zsákol", "Akár 15M Ft kölcsön"), item("520b", "VAL_adaptive")],
    });
    act(() => t.input.focus());
    expect(t.groups()).toEqual(["MC", "Audience", "Keyword & Keyphrase", "Headline"]);
    expect(t.options().at(-1)).toBe('"Akár 15M Ft kölcsön"1');
  });

  it("narrows the list to the word being typed, counted as the grid shows it after the pick", () => {
    const t = setup();
    act(() => t.input.focus());
    typeInto(t.input, "mc:412a OR 41");
    expect(t.options()).toEqual(["mc:413a3"]);
  });

  it("offers after a finished word only what still narrows the grid", () => {
    const t = setup();
    act(() => t.input.focus());
    typeInto(t.input, "mc:412a ");
    // mc:413a and the wizz keyword would leave nothing next to mc:412a.
    expect(t.groups()).toEqual(["Audience"]);
    expect(t.options()).toEqual(["a:HK_wlav1", "a:VAL_adaptive1"]);
  });

  it("writes the picked token into the filter and keeps the list open for the next one", () => {
    const t = setup({ initial: "41" });
    act(() => t.input.focus());
    expect(t.options()).toEqual(["mc:412a2", "mc:413a1"]);
    click(view!.container.querySelectorAll('[role="option"]')[0]!);
    expect(t.value()).toBe("mc:412a ");
    expect(t.options()).toEqual(["a:HK_wlav1", "a:VAL_adaptive1"]);
  });

  it("picks with the arrow keys and Enter", () => {
    const t = setup();
    act(() => t.input.focus());
    t.key("ArrowDown");
    t.key("ArrowDown");
    const active = view!.container.querySelector('[aria-selected="true"]');
    expect(active?.textContent).toBe("mc:413a1");
    expect(t.input.getAttribute("aria-activedescendant")).toBe(active?.id);
    t.key("Enter");
    expect(t.value()).toBe("mc:413a ");
  });

  it("leaves Enter alone when no option is highlighted", () => {
    const t = setup({ initial: "wizz" });
    act(() => t.input.focus());
    t.key("Enter");
    expect(t.value()).toBe("wizz");
  });

  it("closes on Escape and opens again on a click", () => {
    const t = setup();
    act(() => t.input.focus());
    t.key("Escape");
    expect(t.listbox()).toBeNull();
    click(t.input);
    expect(t.listbox()).not.toBeNull();
  });

  it("closes when the input loses focus", () => {
    const t = setup();
    act(() => t.input.focus());
    act(() => t.input.blur());
    expect(t.listbox()).toBeNull();
  });

  it("shows no list when nothing is worth offering", () => {
    const t = setup({ sources: [] });
    act(() => t.input.focus());
    expect(t.listbox()).toBeNull();
    expect(t.input.getAttribute("aria-expanded")).toBe("false");
  });
});
