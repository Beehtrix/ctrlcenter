// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./account-prefs-client", async (load) => {
  const real = await load<typeof import("./account-prefs-client")>();
  return { ...real, flushAccountPrefs: vi.fn(async () => ({ ok: true })) };
});

import { pageIsLeaving } from "./account-prefs-client";
import { signOut } from "./sign-out";

describe("signOut", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("holds the page's own load while it leaves, and lets go when it was kept from leaving", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    // jsdom doesn't navigate: as a page whose "Leave site?" was answered Stay.
    vi.spyOn(console, "error").mockImplementation(() => {});
    await signOut();
    expect(pageIsLeaving()).toBe(true);
    vi.advanceTimersByTime(10_000);
    expect(pageIsLeaving()).toBe(false);
  });
});
