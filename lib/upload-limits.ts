// The upload limits, safe to import from the browser (lib/uploads.ts holds
// the node-only rest).
import { formatBytes } from "./format";

export const MAX_ICON_BYTES = 512 * 1024; // 512 KB

// Why an image can't be taken for its size, saying how big it is (#913):
// "Image must be 1 byte to 512 KB." didn't, for a 6 MB photo. Null when
// it can.
export function uploadSizeProblem(size: number, max: number, what: string): string | null {
  if (size === 0) return "That image is empty.";
  if (size <= max) return null;
  return `That image is ${formatBytes(size)}; ${what} can be at most ${formatBytes(max)}. Use a smaller one.`;
}
