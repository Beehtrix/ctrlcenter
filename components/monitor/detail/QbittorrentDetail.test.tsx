import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { QbittorrentDetail as QbittorrentDetailData, QbittorrentTorrent } from "@/lib/services/qbittorrent";
import { MonitorIntegrationContext } from "../actions";
import QbittorrentDetail from "./QbittorrentDetail";

// qBittorrent's page (#513), as a phone shows it (#870).

const torrent = (name: string, over: Partial<QbittorrentTorrent> = {}): QbittorrentTorrent => ({
  hash: name.padEnd(40, "0").replace(/[^0-9a-f]/g, "a").slice(0, 40),
  name,
  state: "downloading",
  progress: 0.4,
  ratio: 0,
  downSpeed: 0,
  upSpeed: 0,
  size: 1e9,
  eta: null,
  category: "",
  tracker: "",
  seeds: 0,
  peers: 0,
  addedAt: null,
  ...over,
});

const data: QbittorrentDetailData = {
  downSpeed: 0,
  upSpeed: 0,
  counts: { total: 4, downloading: 2, seeding: 0, paused: 0, errored: 1, stalled: 1 },
  session: { sessionDown: 0, sessionUp: 0, allTimeDown: 0, allTimeUp: 0, ratio: null, freeSpace: null, connection: "connected" },
  torrents: [
    torrent("Dune.Part.Two.2024.2160p.UHD.BluRay"),
    torrent("Severance.S02E07.1080p"),
    torrent("The.Long.Chronicles.S01", { state: "stalled" }),
    torrent("linuxmint-22.1-cinnamon-64bit.iso", { state: "error" }),
  ],
};

const mount = (actionsAllowed = true) =>
  render(
    <MonitorIntegrationContext.Provider value="qbittorrent">
      <QbittorrentDetail data={data} actionsAllowed={actionsAllowed} />
    </MonitorIntegrationContext.Provider>
  );

describe("QbittorrentDetail on a phone (#870)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("calls errored torrents amber, and says so first", () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({})));
    mount();
    // The stat, not the list's heading.
    const count = screen.getAllByText("Torrents").find((el) => el.tagName === "SPAN")!.parentElement!;
    // Amber as the deck and the Overview call it, not red.
    expect(count.querySelector(".text-status-warning")).not.toBeNull();
    expect(count.querySelector(".text-status-down")).toBeNull();
    expect(count.textContent).toContain("1 errored · 1 stalled · 2 downloading · 0 seeding");
  });

  it("breaks a long name between its parts", () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({})));
    mount();
    const name = screen.getByTitle("Dune.Part.Two.2024.2160p.UHD.BluRay");
    expect(name.textContent).toBe("Dune.Part.Two.2024.2160p.UHD.BluRay");
    expect(name.querySelectorAll("wbr")).toHaveLength(6);
  });

  it("puts a row's buttons under its bar when there isn't room for both", () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({})));
    mount();
    const recheck = screen.getByRole("button", { name: "Recheck linuxmint-22.1-cinnamon-64bit.iso" });
    expect(recheck.className).toContain("min-h-11");
    const below = recheck.closest("span")!.parentElement!;
    expect(below.className).toContain("flex-wrap");
  });
});
