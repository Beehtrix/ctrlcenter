import { describe, expect, it, vi } from "vitest";
import { gifFrames, squareIcon, squareLayout } from "./squareIcon";

// #838: a non-square icon is centred on a square, its longest side.
describe("squareLayout", () => {
  it("centres a wide image on a square its width", () => {
    expect(squareLayout(400, 100)).toEqual({ side: 400, x: 0, y: 150, w: 400, h: 100 });
  });
  it("centres a tall one, and caps the side at 1024", () => {
    expect(squareLayout(500, 2000)).toEqual({ side: 1024, x: 384, y: 0, w: 256, h: 1024 });
  });
  it("leaves a square one, or one with no size, alone", () => {
    expect(squareLayout(64, 64)).toBeNull();
    expect(squareLayout(0, 10)).toBeNull();
  });
});

// #913: an animated GIF keeps its animation, where a canvas kept its first
// frame alone.
describe("gifFrames", () => {
  const header = [..."GIF89a"].map((c) => c.charCodeAt(0));
  // 1x1, a global colour table of two.
  const screen = [1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 255, 255, 255];
  const loop = [0x21, 0xff, 0x0b, ..."NETSCAPE2.0"].map((c) => (typeof c === "string" ? c.charCodeAt(0) : c)).concat([3, 1, 0, 0, 0]);
  const control = [0x21, 0xf9, 4, 0, 10, 0, 0, 0];
  // A frame with a local colour table, so it's walked past too.
  const frame = [0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0x80, 0, 0, 0, 255, 255, 255, 2, 2, 0x44, 0x01, 0];
  const gif = (...parts: number[][]) => new Uint8Array([...header, ...screen, ...parts.flat(), 0x3b]);

  it("counts one frame in a still GIF", () => {
    expect(gifFrames(gif(control, frame))).toBe(1);
  });
  it("counts more than one in an animated one", () => {
    expect(gifFrames(gif(loop, control, frame, control, frame, control, frame))).toBe(2);
    expect(gifFrames(gif(loop, control, frame, control, frame, control, frame), 10)).toBe(3);
  });
  it("counts none in what isn't a GIF", () => {
    expect(gifFrames(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(0);
  });
  it("sends an animated GIF as it is", async () => {
    const bytes = gif(loop, control, frame, control, frame);
    const file = new File([bytes], "spinner.gif", { type: "image/gif" });
    const draw = vi.fn();
    vi.stubGlobal("createImageBitmap", draw);
    expect(await squareIcon(file)).toBe(file);
    expect(draw).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
