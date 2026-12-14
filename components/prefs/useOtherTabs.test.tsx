import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useOtherTabs } from "./useOtherTabs";

// Another tab's write, as the browser reports it here.
const write = (key: string | null) =>
  window.dispatchEvent(new StorageEvent("storage", { key, storageArea: window.localStorage, newValue: "x" }));
const hidden = (value: boolean) => Object.defineProperty(document, "hidden", { value, configurable: true });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  hidden(false);
});

describe("a change in another tab of this browser (#1045)", () => {
  const settled = () => {
    vi.useFakeTimers();
    const reload = vi.fn();
    const hook = renderHook(() => useOtherTabs(reload));
    vi.advanceTimersByTime(2500);
    return { reload, hook };
  };

  it("loads a tab out of sight again at once", () => {
    const { reload } = settled();
    hidden(true);
    write("ctrlcenter:density");
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("waits for the tab in use to be left", () => {
    const { reload } = settled();
    vi.spyOn(document, "hasFocus").mockReturnValue(true);
    write("ctrlcenter:favorites");
    expect(reload).not.toHaveBeenCalled();
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("leaves a tab where something has been typed as it is", () => {
    const { reload } = settled();
    document.body.dispatchEvent(new Event("input", { bubbles: true }));
    hidden(true);
    write("ctrlcenter:density");
    expect(reload).not.toHaveBeenCalled();
  });

  it("takes no notice of the browser's own keys, or of writes while it loads", () => {
    vi.useFakeTimers();
    const reload = vi.fn();
    renderHook(() => useOtherTabs(reload));
    hidden(true);
    write("ctrlcenter:density");
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2500);
    write("ctrlcenter:prefs-pending");
    write("ctrlcenter:announcement-dismissed");
    expect(reload).not.toHaveBeenCalled();
  });
});
