import { FALLBACK_PALETTE, paletteFromPixels, type Palette } from "./palette";

/**
 * The browser half of the palette engine: the same algorithm the server runs
 * on sharp pixels, fed from a canvas instead. Remote images without CORS
 * headers can't be read, so they fall back to the house palette.
 */
export async function paletteFromImage(src: string): Promise<{ palette: Palette; readable: boolean }> {
  if (!src) return { palette: FALLBACK_PALETTE, readable: false };
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.src = src;
    await img.decode();

    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("no 2d context");

    // object-fit: cover, matching sharp's resize(96, 96, { fit: "cover" })
    const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);

    const { data } = ctx.getImageData(0, 0, size, size);
    return { palette: paletteFromPixels(data, 4), readable: true };
  } catch {
    return { palette: FALLBACK_PALETTE, readable: false };
  }
}

/** Downscales an uploaded image to a JPEG data URL small enough to keep in a draft. */
export async function imageFileToDataUrl(file: File, maxEdge = 1200, quality = 0.86): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}
