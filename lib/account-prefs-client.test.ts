import { afterEach, describe, expect, it, vi } from "vitest";
import { KEEPALIVE_MAX, sendPrefs } from "./account-prefs-client";

// #1097: the keepalive cap is on the whole body, what each value was changed
// from and when included, in bytes.
describe("sendPrefs and keepalive", () => {
  afterEach(() => vi.unstubAllGlobals());

  const sent = () => {
    const inits: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        inits.push(init);
        return Response.json({ ok: true });
      })
    );
    return inits;
  };

  it("keeps a small change's keepalive", async () => {
    const inits = sent();
    await sendPrefs("PATCH", { "ctrlcenter:theme": "dark" }, { keepalive: true });
    expect(inits[0].keepalive).toBe(true);
  });

  it("sends a small change without keepalive when what it was changed from is big", async () => {
    const inits = sent();
    const big = JSON.stringify(Array.from({ length: 6_000 }, (_, i) => `app-${i}`));
    expect(big.length).toBeGreaterThan(KEEPALIVE_MAX);
    await sendPrefs("PATCH", { "ctrlcenter:favorites": '["plex"]' }, { keepalive: true, base: { "ctrlcenter:favorites": big }, at: { "ctrlcenter:favorites": 1 } });
    expect(inits[0].keepalive).toBe(false);
  });

  it("counts bytes, not characters", async () => {
    const inits = sent();
    // Under the cap in characters, over it in UTF-8.
    await sendPrefs("PATCH", { "ctrlcenter:name": "é".repeat(KEEPALIVE_MAX / 2 + 100) }, { keepalive: true });
    expect(inits[0].keepalive).toBe(false);
  });
});
