import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { FALLBACK_PALETTE, paletteFromPixels, type Palette } from "./palette";

async function loadImage(src: string): Promise<Buffer> {
  if (/^https?:\/\//.test(src)) {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`Cover fetch failed (${res.status}): ${src}`);
    return Buffer.from(await res.arrayBuffer());
  }
  return readFile(path.join(process.cwd(), "public", src));
}

/** Build-time palette for a cover. Same algorithm the studio runs in the browser. */
export async function paletteForCover(src: string): Promise<Palette> {
  "use cache";
  try {
    const { data, info } = await sharp(await loadImage(src))
      .resize(96, 96, { fit: "cover" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return paletteFromPixels(data, info.channels);
  } catch (err) {
    console.warn(`[marquee] could not read cover ${src}, using the fallback palette`, err);
    return FALLBACK_PALETTE;
  }
}
