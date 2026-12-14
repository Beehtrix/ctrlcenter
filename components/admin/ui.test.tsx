// @vitest-environment happy-dom
import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NumberField } from "./ui";

function Harness({ clampOnInput = false }: { clampOnInput?: boolean }) {
  const [value, setValue] = useState(10);
  return (
    <NumberField
      label="Entries"
      value={value}
      onChange={setValue}
      min={1}
      max={50}
      clampOnInput={clampOnInput}
    />
  );
}

describe("NumberField At most announcement", () => {
  it("keeps a live region mounted on a clamping field and re-announces", async () => {
    render(<Harness clampOnInput />);
    const input = screen.getByLabelText("Entries");
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");

    fireEvent.change(input, { target: { value: "99" } });
    await waitFor(() => expect(status.textContent).toBe("At most 50."));
    expect(screen.getByRole("status")).toBe(status);

    fireEvent.blur(input);
    expect(status.textContent).toBe("At most 50.");

    fireEvent.change(input, { target: { value: "509" } });
    expect(status.textContent).toBe("");
    await waitFor(() => expect(status.textContent).toBe("At most 50."));
  });

  it("renders no live region on a non-clamping field", () => {
    render(<Harness />);
    const input = screen.getByLabelText("Entries");
    expect(screen.queryByRole("status")).toBeNull();

    fireEvent.change(input, { target: { value: "99" } });
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText("At most 50.")).toBeNull();
  });
});
