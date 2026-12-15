import { describe, it, expect } from "vitest";
import { closingRefs, holders } from "../scripts/claims.mjs";

// #1078: an issue is held by an outside contributor assigned to it, or by
// an open pull request of theirs that closes it, which GitHub often can't
// assign them for.
describe("what outside contributors hold", () => {
  it("reads the issues a pull request closes, one per keyword, as GitHub does", () => {
    expect(closingRefs("fix: capitalize Mode buttons\n\nCloses #1061")).toEqual([1061]);
    expect(closingRefs("Fixes #12, Resolves: #34 and closes #12")).toEqual([12, 34]);
    expect(closingRefs("Mentions #5 and builds on #6")).toEqual([]);
    expect(closingRefs(null)).toEqual([]);
  });

  it("names who holds an issue, by assignment or by pull request, leaving our own out", () => {
    const pulls = [{ number: 998, author: "Beehtrix", head: "x", closes: [860] }];
    expect(holders({ number: 860, assignees: [] }, pulls)).toEqual([{ who: "Beehtrix", by: "#998" }]);
    expect(holders({ number: 751, assignees: ["Daronely"] }, pulls)).toEqual([{ who: "Daronely", by: "assigned" }]);
    expect(holders({ number: 881, assignees: ["boostctrl"] }, pulls)).toEqual([]);
  });
});
