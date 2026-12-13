import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAccountSync } from "./useAccountSync";
import { ACCOUNT_MARK_KEY, OWN_PREFS_KEY, PENDING_KEY, VISITOR_KEY, type AccountPrefsBoot } from "@/lib/account-prefs-keys";
import { flushAccountPrefs, followAccountPrefs, keepOwnPrefsHere, keepsOwnPrefs } from "@/lib/account-prefs-client";

// Sending a signed-in account's preferences back as they change (#637).
let sent: { method: string; values: Record<string, string | null> }[];
let status: number;

beforeEach(() => {
  sent = [];
  status = 200;
  localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      sent.push({ method: init.method!, values: JSON.parse(String(init.body)).values });
      return status === 200 ? Response.json({ ok: true }) : Response.json({ error: "Too big to keep." }, { status });
    })
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete window.__ccAccountPrefs;
});

const boot = (b: Partial<AccountPrefsBoot>) => {
  window.__ccAccountPrefs = { id: "sam", values: null, state: "ok", ...b };
};

describe("useAccountSync", () => {
  it("does nothing for a visitor", async () => {
    const { result } = renderHook(() => useAccountSync(null));
    localStorage.setItem("ctrlcenter:theme", "dark");
    act(() => result.current.changed());
    await flushAccountPrefs();
    expect(sent).toEqual([]);
  });

  it("makes this browser's choices the account's when it had none", async () => {
    localStorage.setItem("ctrlcenter:theme", "dark");
    boot({ state: "upload" });
    renderHook(() => useAccountSync("sam"));
    await vi.waitFor(() => expect(sent).toEqual([{ method: "PUT", values: { "ctrlcenter:theme": "dark" } }]));
  });

  it("sends only what changed, once things settle, and before sign-out", async () => {
    vi.useFakeTimers();
    localStorage.setItem("ctrlcenter:theme", "dark");
    localStorage.setItem("ctrlcenter:font", '{"dark":"inter"}');
    boot({ values: { "ctrlcenter:theme": "dark", "ctrlcenter:font": '{"dark":"inter"}' } });
    const { result } = renderHook(() => useAccountSync("sam"));
    localStorage.setItem("ctrlcenter:theme", "light");
    act(() => result.current.changed());
    localStorage.removeItem("ctrlcenter:font");
    act(() => result.current.changed());
    expect(sent).toEqual([]);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(sent).toEqual([{ method: "PATCH", values: { "ctrlcenter:theme": "light", "ctrlcenter:font": null } }]);

    // A change sign-out catches before its timer goes off.
    localStorage.setItem("ctrlcenter:favorites", '["plex"]');
    act(() => result.current.changed());
    await act(() => flushAccountPrefs());
    expect(sent.at(-1)).toEqual({ method: "PATCH", values: { "ctrlcenter:favorites": '["plex"]' } });
    expect(sent).toHaveLength(2);
  });

  it("says when a change is more than an account keeps", async () => {
    boot({ values: {} });
    const { result } = renderHook(() => useAccountSync("sam"));
    status = 413;
    localStorage.setItem("ctrlcenter:themes", "[]");
    await act(() => flushAccountPrefs());
    expect(result.current.tooLarge).toBe("Too big to keep.");
  });
});

describe("a browser keeping its own choices (#1020)", () => {
  let reload: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
  });

  it("sends nothing while it keeps its own", async () => {
    boot({ state: "own", values: { "ctrlcenter:theme": "light" } });
    const { result } = renderHook(() => useAccountSync("sam"));
    localStorage.setItem("ctrlcenter:theme", "dark");
    act(() => result.current.changed());
    expect(await flushAccountPrefs()).toBe("inactive");
    expect(sent).toEqual([]);
  });

  it("sends what was changed here first, then brings back the browser's own and loads again", async () => {
    localStorage.setItem("ctrlcenter:theme", "light");
    localStorage.setItem("ctrlcenter:dashboard", '{"start":"media"}');
    localStorage.setItem(ACCOUNT_MARK_KEY, "sam");
    localStorage.setItem(VISITOR_KEY, JSON.stringify({ "ctrlcenter:theme": "dark", "ctrlcenter:favorites": '["nas"]' }));
    boot({ values: { "ctrlcenter:theme": "light", "ctrlcenter:dashboard": '{"start":"media"}' } });
    const { result } = renderHook(() => useAccountSync("sam"));
    localStorage.setItem("ctrlcenter:density", "compact");
    act(() => result.current.changed());
    expect(await keepOwnPrefsHere("sam")).toBe("ok");
    expect(sent).toEqual([{ method: "PATCH", values: { "ctrlcenter:density": "compact" } }]);
    expect(localStorage.getItem("ctrlcenter:theme")).toBe("dark");
    expect(localStorage.getItem("ctrlcenter:favorites")).toBe('["nas"]');
    expect(localStorage.getItem("ctrlcenter:density")).toBeNull();
    // The dashboard stays the account's.
    expect(localStorage.getItem("ctrlcenter:dashboard")).toBe('{"start":"media"}');
    expect(localStorage.getItem(ACCOUNT_MARK_KEY)).toBeNull();
    expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
    expect(keepsOwnPrefs("sam")).toBe(true);
    expect(keepsOwnPrefs("ana")).toBe(false);
    expect(reload).toHaveBeenCalled();
  });

  it("keeps what it shows when the browser had nothing of its own", async () => {
    localStorage.setItem("ctrlcenter:theme", "light");
    localStorage.setItem(ACCOUNT_MARK_KEY, "sam");
    localStorage.setItem(VISITOR_KEY, "{}");
    expect(await keepOwnPrefsHere("sam")).toBe("ok");
    expect(localStorage.getItem("ctrlcenter:theme")).toBe("light");
    expect(keepsOwnPrefs("sam")).toBe(true);
  });

  it("changes nothing when the account can't be reached, so nothing made here is lost", async () => {
    localStorage.setItem("ctrlcenter:theme", "light");
    localStorage.setItem(ACCOUNT_MARK_KEY, "sam");
    localStorage.setItem(VISITOR_KEY, JSON.stringify({ "ctrlcenter:theme": "dark" }));
    boot({ values: { "ctrlcenter:theme": "light" } });
    const { result } = renderHook(() => useAccountSync("sam"));
    status = 500;
    localStorage.setItem("ctrlcenter:density", "compact");
    act(() => result.current.changed());
    expect(await keepOwnPrefsHere("sam")).toBe("failed");
    expect(localStorage.getItem("ctrlcenter:theme")).toBe("light");
    expect(localStorage.getItem("ctrlcenter:density")).toBe("compact");
    expect(localStorage.getItem(ACCOUNT_MARK_KEY)).toBe("sam");
    expect(keepsOwnPrefs("sam")).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("follows the account again", () => {
    localStorage.setItem(OWN_PREFS_KEY, "sam");
    followAccountPrefs();
    expect(keepsOwnPrefs("sam")).toBe(false);
    expect(reload).toHaveBeenCalled();
  });
});

describe("in step with the account, whatever the page does (#654)", () => {
  const pending = () => JSON.parse(localStorage.getItem(PENDING_KEY) ?? "null");

  it("marks a change pending at once, and clears it once the account has it", async () => {
    vi.useFakeTimers();
    boot({ values: { "ctrlcenter:theme": "dark" } });
    localStorage.setItem("ctrlcenter:theme", "dark");
    const { result } = renderHook(() => useAccountSync("sam"));
    localStorage.setItem("ctrlcenter:theme", "light");
    act(() => result.current.changed());
    // Before its send: a reload now keeps it.
    expect(pending()).toEqual({ id: "sam", keys: ["ctrlcenter:theme"] });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(sent).toEqual([{ method: "PATCH", values: { "ctrlcenter:theme": "light" } }]);
    expect(pending()).toBeNull();
  });

  it("sends what an earlier page left unconfirmed", async () => {
    localStorage.setItem("ctrlcenter:theme", "light");
    localStorage.setItem(PENDING_KEY, JSON.stringify({ id: "sam", keys: ["ctrlcenter:theme"] }));
    boot({ values: { "ctrlcenter:theme": "dark" } });
    renderHook(() => useAccountSync("sam"));
    await vi.waitFor(() => expect(sent).toEqual([{ method: "PATCH", values: { "ctrlcenter:theme": "light" } }]));
  });

  it("sends one change at a time, in the order they were made", async () => {
    const answers: (() => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init: RequestInit) => {
        sent.push({ method: init.method!, values: JSON.parse(String(init.body)).values });
        return new Promise<Response>((resolve) => answers.push(() => resolve(Response.json({ ok: true }))));
      })
    );
    boot({ values: {} });
    const { result } = renderHook(() => useAccountSync("sam"));
    localStorage.setItem("ctrlcenter:theme", "dark");
    let first!: Promise<unknown>;
    act(() => void (first = flushAccountPrefs()));
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    // A change while the first is still out.
    localStorage.setItem("ctrlcenter:theme", "light");
    let second!: Promise<unknown>;
    act(() => void (second = flushAccountPrefs()));
    // The second waits for the first's answer.
    await new Promise((r) => setTimeout(r, 20));
    expect(sent).toHaveLength(1);
    answers[0]();
    await first;
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1].values).toEqual({ "ctrlcenter:theme": "light" });
    answers[1]();
    await second;
    void result;
  });

  it("keeps a change too large for the account here, and still sends the rest", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const values = JSON.parse(String(init.body)).values;
        sent.push({ method: init.method!, values });
        return "ctrlcenter:themes" in values ? Response.json({ error: "Too big to keep." }, { status: 413 }) : Response.json({ ok: true });
      })
    );
    boot({ values: {} });
    const { result } = renderHook(() => useAccountSync("sam"));
    localStorage.setItem("ctrlcenter:themes", "x".repeat(5000));
    localStorage.setItem("ctrlcenter:theme", "dark");
    await act(async () => expect(await flushAccountPrefs()).toBe("ok"));
    expect(sent.at(-1)).toEqual({ method: "PATCH", values: { "ctrlcenter:theme": "dark" } });
    expect(result.current.tooLarge).toBe("Too big to keep.");
    // A later change goes without it, and isn't refused for it.
    localStorage.setItem("ctrlcenter:favorites", '["plex"]');
    await act(async () => expect(await flushAccountPrefs()).toBe("ok"));
    expect(sent.at(-1)).toEqual({ method: "PATCH", values: { "ctrlcenter:favorites": '["plex"]' } });
  });

  it("sends a big change as the page goes without keepalive, which a browser would refuse", async () => {
    const inits: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        inits.push(init);
        return Response.json({ ok: true });
      })
    );
    boot({ values: {} });
    renderHook(() => useAccountSync("sam"));
    localStorage.setItem("ctrlcenter:theme", "dark");
    window.dispatchEvent(new Event("pagehide"));
    await vi.waitFor(() => expect(inits).toHaveLength(1));
    expect(inits[0].keepalive).toBe(true);
    localStorage.setItem("ctrlcenter:themes", "x".repeat(70_000));
    window.dispatchEvent(new Event("pagehide"));
    await vi.waitFor(() => expect(inits).toHaveLength(2));
    expect(inits[1].keepalive).toBe(false);
  });

  it("says when a page isn't syncing, so a save that wasn't made isn't called saved", async () => {
    expect(await flushAccountPrefs()).toBe("inactive");
  });

});
