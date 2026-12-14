import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
const { HelpSearch } = await import("./HelpSearch");

beforeEach(() => replace.mockClear());

// #1039: the help's search waited for Enter.
describe("the help's search box", () => {
  it("narrows the results a moment after typing stops, on the help's front page", async () => {
    const user = userEvent.setup();
    render(<HelpSearch />);
    await user.type(screen.getByRole("searchbox", { name: "Search help" }), "pass key");
    expect(replace).not.toHaveBeenCalled();
    await act(() => new Promise((r) => setTimeout(r, 300)));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/help?q=pass%20key", { scroll: false });
    // Emptied, all of help again.
    await user.clear(screen.getByRole("searchbox", { name: "Search help" }));
    await act(() => new Promise((r) => setTimeout(r, 300)));
    expect(replace).toHaveBeenLastCalledWith("/help", { scroll: false });
  });

  it("waits for Enter in a topic's side bar", async () => {
    const user = userEvent.setup();
    render(<HelpSearch compact />);
    await user.type(screen.getByRole("searchbox", { name: "Search help" }), "bangs");
    await act(() => new Promise((r) => setTimeout(r, 300)));
    expect(replace).not.toHaveBeenCalled();
  });
});
