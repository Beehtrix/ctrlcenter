import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { NumberField, NumberRow } from "./ui";

// A field that keeps its own value, the way a real form does.
function Harness({ clamp }: { clamp: boolean }) {
  const [value, setValue] = useState(1);
  return (
    <NumberRow
      label="Entries to show"
      min={1}
      max={15}
      clampOnInput={clamp}
      value={value}
      onChange={setValue}
    />
  );
}

describe("number fields and the clamp note (#929)", () => {
  it("keeps a field that clamps at its top and says so once", async () => {
    const user = userEvent.setup();
    render(<Harness clamp />);
    const input = screen.getByLabelText("Entries to show") as HTMLInputElement;

    await user.clear(input);
    await user.type(input, "20");

    expect(input.value).toBe("15");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("At most 15.");

    // Leaving the field keeps the note for the screen reader; the next keystroke clears it.
    await user.tab();
    expect(screen.getByRole("status").textContent).toBe("At most 15.");
  });

  it("leaves a field without clampOnInput to the range message, and renders no live region", async () => {
    const user = userEvent.setup();
    render(<Harness clamp={false} />);
    const input = screen.getByLabelText("Entries to show") as HTMLInputElement;

    await user.clear(input);
    await user.type(input, "20");

    // Not clamped: the number stays as typed and the range message explains it.
    expect(input.value).toBe("20");
    expect(screen.getByRole("alert").textContent).toBe("Enter a whole number from 1 to 15.");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    // No clamp can happen here, so there is nothing to announce and no live region.
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders no live region on a stacked NumberField that doesn't clamp either", () => {
    render(
      <NumberField label="Port" min={1} max={65535} value={8080} onChange={() => {}} />
    );
    expect(screen.queryByRole("status")).toBeNull();
  });
});
