import { afterEach, describe, expect, it, vi } from "vitest";
import { packGrid, prepackScript } from "./packGrid";

// A grid of cells whose measured heights are given (jsdom lays nothing out).
function gridOf(heights: number[], space: Record<number, Record<string, string>> = {}) {
  const grid = document.createElement("div");
  heights.forEach((h, i) => {
    const cell = document.createElement("div");
    for (const [k, v] of Object.entries(space[i] ?? {})) cell.dataset[k] = v;
    cell.getBoundingClientRect = () => ({ height: h }) as DOMRect;
    grid.append(cell);
  });
  document.body.append(grid);
  return grid;
}

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("packGrid", () => {
  it("spans each cell by its height, its own space and the gap, on a large screen", () => {
    const grid = gridOf([100, 0, 40], { 2: { spaceTop: "8" } });
    packGrid(grid, 32, true);
    const [a, empty, c] = Array.from(grid.children) as HTMLElement[];
    expect(grid.style.gridAutoRows).toBe("4px");
    expect(a.style.gridRowEnd).toBe("span 33"); // (100 + 32) / 4
    expect(a.style.marginBottom).toBe("32px");
    expect(empty.style.position).toBe("absolute");
    expect(c.style.gridRowEnd).toBe("span 20"); // (40 + 8 + 32) / 4
    expect(c.style.marginTop).toBe("8px");
  });

  it("leaves rows to the gap in one column", () => {
    const grid = gridOf([100]);
    packGrid(grid, 24, false);
    expect(grid.style.rowGap).toBe("24px");
    expect((grid.children[0] as HTMLElement).style.gridRowEnd).toBe("");
  });
});

describe("the grid's first layout, as an inline script (#957)", () => {
  const run = (grid: HTMLElement, gap: number) => {
    const script = document.createElement("script");
    grid.after(script);
    Object.defineProperty(document, "currentScript", { value: script, configurable: true });
    try {
      new Function(prepackScript(gap))();
    } finally {
      Object.defineProperty(document, "currentScript", { value: null, configurable: true });
    }
  };

  it("lays out the grid before it on a large screen, and leaves its observer for the hook to stop", () => {
    const observed: Element[] = [];
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe(el: Element) {
          observed.push(el);
        }
        disconnect() {}
      }
    );
    const grid = gridOf([100, 40]);
    run(grid, 32);
    expect((grid.children[0] as HTMLElement).style.gridRowEnd).toBe("span 33");
    expect(observed).toHaveLength(3);
    expect((grid as unknown as { __prepack?: unknown }).__prepack).toBeDefined();
  });

  it("does nothing on a small screen, where the hook's first pass is the same as none", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("ResizeObserver", class {});
    const grid = gridOf([100]);
    run(grid, 32);
    expect(grid.style.gridAutoRows).toBe("");
  });
});
