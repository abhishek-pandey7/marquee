// Prints the palette Marquee derives from each cover, with contrast ratios.
// Usage: npx tsx scripts/palette-check.ts public/releases/*/cover.webp
import sharp from "sharp";
import { paletteFromPixels } from "../lib/palette";

const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (h: string) => {
  const [r, g, b] = hexToRgb(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return ((x + 0.05) / (y + 0.05)).toFixed(2);
};

for (const file of process.argv.slice(2)) {
  const { data, info } = await sharp(file).resize(96, 96, { fit: "cover" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const p = paletteFromPixels(data, info.channels);
  console.log(`\n${file}  hue ${p.hue.toFixed(0)}  accentHue ${p.accentHue.toFixed(0)}`);
  for (const [mode, s] of Object.entries({ dark: p.dark, light: p.light })) {
    console.log(
      `  ${mode.padEnd(5)} surface ${s.surface} ink ${s.ink} (${ratio(s.ink, s.surface)}) muted ${s.muted} (${ratio(s.muted, s.raised)} on raised) accent ${s.accent} (${ratio(s.accent, s.raised)} on raised) onAccent ${s.onAccent} (${ratio(s.onAccent, s.accent)})`,
    );
  }
}
