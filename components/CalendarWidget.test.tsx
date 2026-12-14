import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import CalendarWidget from "./CalendarWidget";

// #954: a feed that couldn't be read read as a quiet week.
describe("the calendar card", () => {
  it("says a calendar couldn't be read, and keeps No upcoming events for a quiet week", () => {
    const { unmount } = render(<CalendarWidget events={[]} now={Date.now()} enabled unreadable />);
    screen.getByText("This calendar couldn't be read just now.");
    expect(screen.queryByText("No upcoming events.")).toBeNull();
    unmount();
    render(<CalendarWidget events={[]} now={Date.now()} enabled />);
    screen.getByText("No upcoming events.");
  });
});
