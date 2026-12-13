import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MonitorEntry } from "@/lib/monitor";
import CommandDeck from "./CommandDeck";

// #936: the list's "and N more" was plain text, out of reach of a mouse
// and the keyboard alike; on the Integrations page it opens Problems.
const offline = (n: number): MonitorEntry =>
  ({
    id: `sonarr${n}`,
    type: "sonarr",
    label: `Sonarr ${n}`,
    configured: true,
    enabled: true,
    urlSet: true,
    actionsAllowed: false,
    error: "Couldn't connect",
    at: 1,
    data: null,
  }) as MonitorEntry;
const seven = Array.from({ length: 7 }, (_, i) => offline(i + 1));

describe("the deck's \"and N more\"", () => {
  it("is a button that shows the rest, by keyboard too", async () => {
    const show = vi.fn();
    render(<CommandDeck snapshot={seven} now={0} onShowProblems={show} />);
    const more = screen.getByRole("button", { name: "and 2 more, from Sonarr 6 and Sonarr 7" });
    await userEvent.click(more);
    expect(show).toHaveBeenCalledTimes(1);
    more.focus();
    await userEvent.keyboard("{Enter}");
    expect(show).toHaveBeenCalledTimes(2);
  });

  it("stays words where there's nothing to open", () => {
    render(<CommandDeck snapshot={seven} now={0} />);
    expect(screen.queryByRole("button", { name: /more/ })).toBeNull();
    expect(screen.getByText("and 2 more, from Sonarr 6 and Sonarr 7")).toBeTruthy();
  });
});

// #936: the ring's name said how many answer, and nothing of what's red.
describe("the deck's ring", () => {
  it("says what's offline, red or amber, as its legend does", () => {
    render(<CommandDeck snapshot={seven} now={0} />);
    expect(screen.getByRole("img", { name: "0 of 7 services answering, 7 offline" })).toBeTruthy();
  });
});

