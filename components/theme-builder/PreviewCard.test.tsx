import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { PreviewCard } from "./PreviewCard";

afterEach(() => vi.useRealTimers());

// The preview greets as the home page does at this hour (#911), where it
// said "Good evening" at any hour.
describe("PreviewCard", () => {
  it("greets for the hour, as the home page does", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 14, 0, 30));
    render(<PreviewCard mode="dark" />);
    expect(await screen.findByText("Good night")).toBeTruthy();
  });

  it("says good morning in the morning", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 14, 9, 0));
    render(<PreviewCard mode="light" />);
    expect(await screen.findByText("Good morning")).toBeTruthy();
  });
});
