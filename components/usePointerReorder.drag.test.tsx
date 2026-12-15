import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { usePointerReorder } from "./usePointerReorder";

// #880: dragging a card down the page with a mouse selected the text of
// every card it passed, and left it selected after the drop.
describe("a mouse drag", () => {
  it("selects no text while it's on, and lets text be selected after", () => {
    // jsdom has no matchMedia, which the drop asks.
    window.matchMedia = ((query: string) =>
      ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList) as typeof window.matchMedia;
    const grid = document.createElement("div");
    const card = document.createElement("div");
    card.setAttribute("data-widget-id", "a");
    card.textContent = "A card's words";
    grid.append(card);
    document.body.append(grid);
    const { result } = renderHook(() => usePointerReorder({ enabled: true, gridRef: { current: grid }, onMove: () => {} }));

    // The press has begun selecting the card's words.
    window.getSelection()?.selectAllChildren(card);
    act(() =>
      result.current.begin(
        { button: 0, pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 10, target: card, currentTarget: card } as unknown as React.PointerEvent<HTMLElement>,
        "a",
        0
      )
    );
    // From the press on, no selection can start, before the drag is on.
    const early = new Event("selectstart", { cancelable: true });
    card.dispatchEvent(early);
    expect(early.defaultPrevented).toBe(true);
    act(() => {
      window.dispatchEvent(Object.assign(new MouseEvent("pointermove", { clientX: 10, clientY: 80 }), { pointerId: 1 }));
    });
    expect(document.body.style.getPropertyValue("user-select")).toBe("none");
    expect(window.getSelection()?.toString()).toBe("");

    act(() => {
      window.dispatchEvent(Object.assign(new MouseEvent("pointerup", { clientX: 10, clientY: 80 }), { pointerId: 1 }));
    });
    expect(document.body.style.getPropertyValue("user-select")).toBe("");
    const after = new Event("selectstart", { cancelable: true });
    card.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
    grid.remove();
  });
});
