import { describe, it, expect } from "vitest";
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WallpaperFields } from "./WallpaperFields";
import type { Wallpaper } from "@/lib/theme";

// A review of the try-out's fixes: "Your own image" takes what's typed only
// on leaving the box, and only if it's an image's address. In settings that
// save themselves (admin → Look, a theme's editor) a load of the page to show
// another device's change wiped an address still being put right.
function Fields() {
  const [value, setValue] = useState<Wallpaper | null>(null);
  return (
    <div data-text-kept="true">
      <WallpaperFields value={value} onChange={setValue} idPrefix="wp" />
    </div>
  );
}

describe("WallpaperFields' own image", () => {
  it("is a draft a load would lose until what's typed is taken", async () => {
    const user = userEvent.setup();
    render(<Fields />);
    const box = screen.getByLabelText("Your own image");
    expect(box.hasAttribute("data-text-kept")).toBe(false);
    await user.type(box, "not an address");
    expect(box.getAttribute("data-text-kept")).toBe("false");
    await user.tab();
    // Refused, it's still a draft.
    expect(box.getAttribute("data-text-kept")).toBe("false");
    await user.clear(box);
    await user.type(box, "https://img.example/sky.jpg");
    await user.tab();
    // Taken: the settings have it.
    expect(box.hasAttribute("data-text-kept")).toBe(false);
  });
});
