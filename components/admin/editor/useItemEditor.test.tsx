import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SAVE_DELAY_MS, useItemEditor } from "./useItemEditor";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("../AdminContext", () => ({ useLeaveGuard: () => {} }));

type Draft = { name: string };

// #1093: leaving the page while a save is out kept what was typed after it
// started from ever being saved.
describe("useItemEditor, leaving with a save still out", () => {
  afterEach(() => vi.useRealTimers());

  const setup = () => {
    let release: () => void = () => {};
    const calls: { draft: Draft; leaving?: boolean }[] = [];
    const save = vi.fn((_id: string, draft: Draft, opts?: { leaving?: boolean }) => {
      calls.push({ draft: { ...draft }, leaving: opts?.leaving });
      return calls.length === 1 ? new Promise<void>((r) => (release = r)) : Promise.resolve();
    });
    const hook = renderHook(() =>
      useItemEditor<Draft>({
        basePath: "/admin/apps",
        initialEdit: "plex",
        draftOf: () => ({ name: "Plex" }),
        stored: (d) => d,
        validate: () => null,
        save,
        add: async () => ({ id: "x" }),
      })
    );
    return { hook, calls, release: () => release() };
  };

  it("saves what was typed after the save went, once it's back", async () => {
    vi.useFakeTimers();
    const { hook, calls, release } = setup();
    act(() => hook.result.current.update({ name: "Plex 1" }));
    act(() => vi.advanceTimersByTime(SAVE_DELAY_MS));
    expect(calls).toEqual([{ draft: { name: "Plex 1" }, leaving: undefined }]);
    act(() => hook.result.current.update({ name: "Plex 2" }));
    hook.unmount();
    expect(calls).toHaveLength(1);
    await act(async () => release());
    expect(calls).toEqual([
      { draft: { name: "Plex 1" }, leaving: undefined },
      { draft: { name: "Plex 2" }, leaving: true },
    ]);
  });

  it("sends nothing more when nothing was typed after it", async () => {
    vi.useFakeTimers();
    const { hook, calls, release } = setup();
    act(() => hook.result.current.update({ name: "Plex 1" }));
    act(() => vi.advanceTimersByTime(SAVE_DELAY_MS));
    hook.unmount();
    await act(async () => release());
    expect(calls).toHaveLength(1);
  });
});
