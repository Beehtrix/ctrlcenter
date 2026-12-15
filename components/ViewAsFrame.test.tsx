import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { configSchema } from "@/lib/schema";
import type { PublicConfig } from "@/lib/api-auth";
import { NotTheirs } from "./ViewAsFrame";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }),
  usePathname: () => "/admin/view-as/sam",
}));

vi.mock("./PrefsProvider", async (original) => ({
  ...(await original<typeof import("./PrefsProvider")>()),
  NoPrefsOfTheirs: ({ children }: { children: React.ReactNode }) => children,
  useLookPrefs: () => ({ surfaceIsLight: false }),
}));

const pub = {
  config: configSchema.parse({}),
  viewer: { account: { id: "sam", name: "Sam", enabled: true, role: "member", groups: [] }, isAdmin: false },
} as unknown as PublicConfig;

// #958: under View as, the Help and their account page said "Sam can't open
// this page: for them, it isn't there", which isn't so.
describe("an address under View as that it doesn't show", () => {
  it("says the Help is theirs too, and opens it as you", () => {
    render(<NotTheirs pub={pub} current="/help/getting-around" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The Help isn't shown here");
    expect(screen.getByRole("link", { name: "Open it as yourself" }).getAttribute("href")).toBe("/help/getting-around");
    expect(screen.queryByText(/can't open this page/)).toBeNull();
  });

  it("says their account page is theirs alone, with the way to their account here", () => {
    render(<NotTheirs pub={pub} current="/account" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Their account is theirs alone");
    expect(screen.getByRole("link", { name: "Their account in Accounts & groups" }).getAttribute("href")).toBe("/admin/people?edit=sam");
  });

  it("says a page that isn't theirs isn't", () => {
    render(<NotTheirs pub={pub} current="/b/garage" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Not one of theirs");
    expect(screen.getByText(/Sam can't open this page/)).toBeTruthy();
  });
});
