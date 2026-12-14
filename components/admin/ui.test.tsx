import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TextField } from "./ui";

// #916, #928, #940: a field with a limit says so once it's reached. The
// note is a status in the page from the start, outside the label, so the
// field's name stays its own and the note describes it.
describe("TextField with a limit", () => {
  it("names the field by its label alone, described by its note", () => {
    const { rerender } = render(<TextField label="Name" maxLength={5} value="abc" onChange={() => {}} />);
    const field = screen.getByRole("textbox", { name: "Name" });
    const note = document.getElementById(field.getAttribute("aria-describedby")!)!;
    expect(note.getAttribute("role")).toBe("status");
    expect(note.textContent).toBe("");
    rerender(<TextField label="Name" maxLength={5} value="abcde" onChange={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Name" })).toBe(field);
    expect(note.textContent).toBe("It takes up to 5 characters.");
  });

  it("keeps a description it was given", () => {
    render(<TextField label="Name" maxLength={5} aria-describedby="elsewhere" value="" onChange={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Name" }).getAttribute("aria-describedby")).toMatch(/^elsewhere \S+$/);
  });

  it("is a plain labelled field without one", () => {
    const { container } = render(<TextField label="Name" value="" onChange={() => {}} />);
    expect(container.firstElementChild!.tagName).toBe("LABEL");
    expect(screen.getByRole("textbox", { name: "Name" }).hasAttribute("aria-describedby")).toBe(false);
  });
});
