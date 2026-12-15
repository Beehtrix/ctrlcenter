import { describe, it, expect } from "vitest";
import { actionFailure } from "./actions";

// #869: a refused action read as a bare "HTTP 404".
describe("actionFailure", () => {
  it("says what didn't happen, and why in words", () => {
    expect(actionFailure("qBittorrent", "recheck Aftersun", "HTTP 404")).toBe("qBittorrent didn't recheck Aftersun: it answered 404");
    expect(actionFailure("Seerr", "approve Dune", "Couldn't connect")).toBe("Seerr didn't approve Dune: it couldn't be reached");
    expect(actionFailure("Seerr", "approve Dune", "Timed out")).toBe("Seerr didn't approve Dune: it didn't answer in time");
    expect(actionFailure("Docker", "stop plex", "Network error")).toBe("Docker didn't stop plex: CtrlCenter couldn't be reached");
  });

  it("passes on a reason that's already words, and leaves out one that says nothing", () => {
    expect(actionFailure("Compose box", "stop plex", "No such container: it may have been removed")).toBe(
      "Compose box didn't stop plex: No such container: it may have been removed"
    );
    expect(actionFailure("Portainer", "restart plex", "Action failed")).toBe("Portainer didn't restart plex.");
    expect(actionFailure("Portainer", "restart plex", undefined)).toBe("Portainer didn't restart plex.");
  });
});
