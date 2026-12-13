import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { newInstance, settingsSchema, type InstanceOf } from "@/lib/schema";
import { useSettingsDraft } from "./useSettingsDraft";

afterEach(() => vi.unstubAllGlobals());

// A feed card's URL rows as Boards & widgets opens them: half-typed blank
// rows saved earlier are trimmed, and a card with none left keeps one to
// type into, as it had when it was added (#951).
describe("a feed card's URL rows in the draft", () => {
  const draft = (...urls: string[][]) => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({})));
    const widgets = urls.map((u, i) => ({ ...newInstance("feed", `feed-${i}`), urls: u }));
    const { result } = renderHook(() => useSettingsDraft(settingsSchema.parse({}), widgets, [], [], []));
    return result.current.widgets.map((w) => (w as InstanceOf<"feed">).urls);
  };

  it("trims blank rows, and keeps a box to type into when none are left", () => {
    expect(draft(["", "https://news.example/rss", " "], [""], [])).toEqual([["https://news.example/rss"], [""], [""]]);
  });
});
