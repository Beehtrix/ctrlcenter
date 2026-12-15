// Squaring an uploaded icon in the admin's browser (#838): a non-square
// raster logo (a wide wordmark used as the favicon) is centred on a
// transparent square canvas, its longest side, so a browser tab or a PWA
// doesn't stretch it. The server once did this with sharp, whose native
// image libraries came under a dozen licences; the browser's canvas needs
// none. SVG (keeps its own ratio) and ICO (already square) pass through, as
// does anything the browser can't read, or a result over the upload limit:
// an upload never fails on this. So does an animated GIF: drawn on a canvas
// it became a still PNG of its first frame, without a word (#913). Its tile
// is square however it's shaped (IconPicker).
import { MAX_ICON_BYTES } from "@/lib/upload-limits";

const SQUARABLE = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
// The largest side a squared icon is drawn at.
const MAX_SIDE = 1024;

// Where the image goes on its square: the square's side, and the image's
// size and offset in it. Null when it's square already.
export function squareLayout(width: number, height: number): { side: number; x: number; y: number; w: number; h: number } | null {
  if (!(width > 0 && height > 0) || width === height) return null;
  const side = Math.min(MAX_SIDE, Math.max(width, height));
  const scale = side / Math.max(width, height);
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  return { side, x: Math.floor((side - w) / 2), y: Math.floor((side - h) / 2), w, h };
}

// How many frames a GIF has, counting no further than `upTo`: its image
// descriptors, walked past its colour tables, extensions and image data.
// 0 for what isn't a GIF.
export function gifFrames(b: Uint8Array, upTo = 2): number {
  if (b.length < 13 || b[0] !== 0x47 || b[1] !== 0x49 || b[2] !== 0x46) return 0;
  const table = (flags: number) => (flags & 0x80 ? 3 * (1 << ((flags & 0x07) + 1)) : 0);
  let i = 13 + table(b[10]);
  const skipSubBlocks = () => {
    while (i < b.length) {
      const n = b[i++];
      if (n === 0) return;
      i += n;
    }
  };
  let frames = 0;
  while (i < b.length) {
    const kind = b[i++];
    if (kind === 0x21) {
      // An extension: its label, then its sub-blocks.
      i++;
      skipSubBlocks();
    } else if (kind === 0x2c) {
      if (++frames >= upTo) break;
      const flags = b[i + 8];
      // The descriptor, a local colour table, the LZW code size, the data.
      i += 9 + table(flags) + 1;
      skipSubBlocks();
    } else break; // the trailer, or something it can't read
  }
  return frames;
}

export async function squareIcon(file: File): Promise<File> {
  if (!SQUARABLE.has(file.type)) return file;
  try {
    if (file.type === "image/gif" && gifFrames(new Uint8Array(await file.arrayBuffer())) > 1) return file;
    const bitmap = await createImageBitmap(file);
    const at = squareLayout(bitmap.width, bitmap.height);
    if (!at) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = at.side;
    canvas.height = at.side;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, at.x, at.y, at.w, at.h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob || blob.size > MAX_ICON_BYTES) return file;
    return new File([blob], file.name.replace(/\.[^.]*$/, "") + ".png", { type: "image/png" });
  } catch {
    return file;
  }
}
