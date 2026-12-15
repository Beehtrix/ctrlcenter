import { describe, it, expect } from "vitest";
import { cutText, groupName, text } from "./common";

// Names cut to fit (#900, #874): at a word, said with "…", no bracket left
// open.
describe("cutText", () => {
  it("leaves a name that fits as it is", () => {
    expect(cutText("  Plex  ", 60)).toBe("Plex");
    expect(cutText("x".repeat(60), 60)).toBe("x".repeat(60));
  });

  it("cuts at a word, with an ellipsis", () => {
    const cut = cutText("The reverse proxy in front of every internal service we run at home", 40);
    expect(cut).toBe("The reverse proxy in front of every…");
    expect(cut.length).toBeLessThanOrEqual(40);
  });

  it("drops a bracket opened late, with what follows it", () => {
    const cut = cutText("Things we run in the basement rack behind the water heater (garage, left side)", 60);
    expect(cut).toBe("Things we run in the basement rack behind the water heater…");
  });

  it("closes a bracket opened early", () => {
    const cut = cutText("Media (things we watch on the big TV in the living room and the den)", 60);
    expect(cut).toBe("Media (things we watch on the big TV in the living room…)");
    expect(cut.length).toBeLessThanOrEqual(60);
  });

  it("never cuts an emoji in half", () => {
    const cut = cutText(`${"a".repeat(58)}\u{1F3AC}\u{1F3AC}`, 60);
    expect(cut).toBe(`${"a".repeat(58)}…`);
    expect(/[\uD800-\uDFFF]/.test(cut.replace(/\u{1F3AC}/gu, ""))).toBe(false);
    expect(text(`${"b".repeat(9)}\u{1F3AC}`, 10)).toBe("b".repeat(9));
  });

  it("cuts a name without spaces where it must", () => {
    const cut = cutText("a".repeat(70), 60);
    expect(cut).toBe(`${"a".repeat(59)}…`);
  });
});

describe("groupName", () => {
  it("notes a group whose name it cut", () => {
    const ctx = { icons: null, cutGroups: new Set<string>() };
    expect(groupName("Media", ctx)).toBe("Media");
    expect(ctx.cutGroups.size).toBe(0);
    const long = groupName("Things we run in the basement rack behind the water heater (garage)", ctx);
    expect([...ctx.cutGroups]).toEqual([long]);
  });
});
