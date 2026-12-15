import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChipToggles } from "./ChipGroup";

// #958: a chip that was on was only a shade darker than the rest, which in
// light mode was hard to tell apart.
describe("ChipToggles", () => {
  it("ticks the chips that are on, and only those", () => {
    render(
      <ChipToggles
        label="Groups"
        options={[
          { value: "family", label: "family" },
          { value: "ops", label: "ops" },
        ]}
        selected={["ops"]}
        onChange={() => {}}
      />
    );
    const on = screen.getByRole("button", { name: "ops" });
    const off = screen.getByRole("button", { name: "family" });
    expect(on.getAttribute("aria-pressed")).toBe("true");
    expect(on.querySelector("svg")).not.toBeNull();
    expect(off.querySelector("svg")).toBeNull();
  });
});
