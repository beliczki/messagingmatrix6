// The share filter as a combobox (Robi, 2026-11-29): clicking into it lists
// what is worth filtering on, typing narrows the list, and picking an option
// writes its token into the filter — the same text a person could have typed,
// so the grid and the URL follow it the way they follow typing.
import { useState } from "react";
import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import ShareFilterInput from "@/app/share/[id]/ShareFilterInput";
import type { FilterSuggestion } from "@/lib/share-filter-suggestions";
import { click, mount, typeInto } from "./dom";

const SUGGESTIONS: FilterSuggestion[] = [
  { kind: "mc", token: "mc:412a", count: 10 },
  { kind: "mc", token: "mc:413a", count: 9 },
  { kind: "audience", token: "a:HK_wlav", count: 4 },
  { kind: "keyword", token: "easypay_wizzair", count: 2 },
];

function Harness({ initial = "", suggestions = SUGGESTIONS }: { initial?: string; suggestions?: FilterSuggestion[] }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <ShareFilterInput value={value} onChange={setValue} suggestions={suggestions} />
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
    expect(t.groups()).toEqual(["MC", "Audience", "Keyword"]);
    expect(t.options()).toEqual(["mc:412a10", "mc:413a9", "a:HK_wlav4", "easypay_wizzair2"]);
  });

  it("narrows the list to the word being typed", () => {
    const t = setup();
    act(() => t.input.focus());
    typeInto(t.input, "mc:412a OR 41");
    expect(t.options()).toEqual(["mc:413a9"]);
  });

  it("writes the picked token into the filter and keeps the list open for the next one", () => {
    const t = setup({ initial: "41" });
    act(() => t.input.focus());
    click(view!.container.querySelectorAll('[role="option"]')[1]!);
    expect(t.value()).toBe("mc:413a ");
    expect(t.options()).toEqual(["mc:412a10", "a:HK_wlav4", "easypay_wizzair2"]);
  });

  it("picks with the arrow keys and Enter", () => {
    const t = setup();
    act(() => t.input.focus());
    t.key("ArrowDown");
    t.key("ArrowDown");
    const active = view!.container.querySelector('[aria-selected="true"]');
    expect(active?.textContent).toBe("mc:413a9");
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
    const t = setup({ suggestions: [] });
    act(() => t.input.focus());
    expect(t.listbox()).toBeNull();
    expect(t.input.getAttribute("aria-expanded")).toBe("false");
  });
});
