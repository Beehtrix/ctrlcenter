// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./account-prefs-client", async (load) => {
  const real = await load<typeof import("./account-prefs-client")>();
  return { ...real, flushAccountPrefs: vi.fn(async () => ({ ok: true })) };
});

import { pageIsLeaving } from "./account-prefs-client";
import { noteSignedOut, reloadWhenShownAfterSignOut, signOut } from "./sign-out";

const SIGNED_OUT_KEY = "ctrlcenter:signed-out-at";
const shown = (persisted: boolean) => window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
// A page that doesn't go, as jsdom's doesn't, with its reload watched.
const stayingPage = () => {
  const reload = vi.fn();
  vi.stubGlobal("location", { ...window.location, reload, href: "/account" });
  return reload;
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.style.visibility = "";
});

describe("signOut", () => {
  it("holds the page's own load while it leaves, and lets go when it was kept from leaving", async () => {
    vi.useFakeTimers();
    stayingPage();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    await signOut();
    expect(pageIsLeaving()).toBe(true);
    vi.advanceTimersByTime(10_000);
    expect(pageIsLeaving()).toBe(false);
    shown(true);
  });

  // #1109: a sign-out slower than the timer, as a provider's can be, still
  // leaves a page that loads again when Back brings it back.
  it("loads the page again when Back brings it back, even after the timer let go", async () => {
    vi.useFakeTimers();
    const reload = stayingPage();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    await signOut();
    vi.advanceTimersByTime(10_000);
    shown(false);
    expect(reload).not.toHaveBeenCalled();
    shown(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("leaves a mark for the browser's other pages once the session has ended", async () => {
    stayingPage();
    let markedFirst = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        markedFirst = localStorage.getItem(SIGNED_OUT_KEY) !== null;
        return new Response("{}", { status: 200 });
      })
    );
    await signOut();
    expect(markedFirst).toBe(false);
    expect(localStorage.getItem(SIGNED_OUT_KEY)).not.toBeNull();
    shown(true);
  });
});

describe("reloadWhenShownAfterSignOut", () => {
  it("hides a page from before a sign-out and loads it again when it's brought back from the cache", () => {
    const reload = stayingPage();
    noteSignedOut();
    const stop = reloadWhenShownAfterSignOut();
    // Signed out after this page started, here or in another tab.
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
    noteSignedOut();
    shown(false);
    expect(reload).not.toHaveBeenCalled();
    shown(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.visibility).toBe("hidden");
    stop();
    shown(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("leaves a page alone with no sign-out since it started", () => {
    const reload = stayingPage();
    shown(true);
    noteSignedOut();
    const stop = reloadWhenShownAfterSignOut();
    shown(true);
    expect(reload).not.toHaveBeenCalled();
    expect(document.documentElement.style.visibility).toBe("");
    stop();
  });
});
