/**
 * Cover art in, page colors out.
 *
 * Pure function over RGBA pixels so the exact same algorithm runs on the
 * server (pixels from sharp at build time) and in the studio builder
 * (pixels from a canvas). Colors are chosen in OKLCH, then every text and
 * accent pairing is pushed until it clears WCAG AA against its surface.
 */

export type Scheme = {
  surface: string;
  raised: string;
  line: string;
  ink: string;
  muted: string;
  accent: string;
  onAccent: string;
};

export type Palette = { dark: Scheme; light: Scheme; hue: number; accentHue: number };

type LCH = { l: number; c: number; h: number };

// ---------- color math (OKLab, Björn Ottosson) ----------

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklch(r8: number, g8: number, b8: number): LCH {
  const r = toLinear(r8 / 255);
  const g = toLinear(g8 / 255);
  const b = toLinear(b8 / 255);
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h };
}

function oklchToLinear({ l, c, h }: LCH): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

const inGamut = (rgb: number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** Reduce chroma until the color fits sRGB, keeping lightness and hue. */
function clampToGamut(color: LCH): [number, number, number] {
  let rgb = oklchToLinear(color);
  if (inGamut(rgb)) return rgb;
  let lo = 0;
  let hi = color.c;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLinear({ ...color, c: mid }))) lo = mid;
    else hi = mid;
  }
  rgb = oklchToLinear({ ...color, c: lo });
  return rgb;
}

function hex(color: LCH): string {
  return (
    "#" +
    clampToGamut(color)
      .map((v) => Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, v))))) * 255))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function luminanceOf(color: LCH): number {
  const [r, g, b] = clampToGamut(color).map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: LCH, b: LCH): number {
  const la = luminanceOf(a);
  const lb = luminanceOf(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** WCAG contrast ratio between two #rrggbb colors. */
export function contrastHex(a: string, b: string): number {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => toLinear(parseInt(h.slice(i, i + 2), 16) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Muted text and the accent aim past AA's 4.5:1: the blurred artwork glowing
 * behind the hero lifts the real background, and this is the headroom for it.
 */
const TEXT_TARGET = 5.4;

/** Walk lightness in one direction until the pair clears the target ratio. */
function untilContrast(color: LCH, against: LCH, target: number, direction: 1 | -1): LCH {
  let next = { ...color };
  for (let i = 0; i < 60 && contrast(next, against) < target; i++) {
    next = { ...next, l: Math.min(0.99, Math.max(0.02, next.l + 0.01 * direction)) };
  }
  return next;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// ---------- reading the cover ----------

type Bin = { weight: number; c: number; l: number; x: number; y: number };

/**
 * @param pixels RGBA bytes, ideally from a ~64x64 downscale of the cover.
 */
export function paletteFromPixels(pixels: ArrayLike<number>, channels = 4): Palette {
  const BIN_COUNT = 24;
  const newBins = (): Bin[] => Array.from({ length: BIN_COUNT }, () => ({ weight: 0, c: 0, l: 0, x: 0, y: 0 }));
  const bins = newBins(); // every chromatic pixel: where the accent comes from
  const shadowBins = newBins(); // the darker half: where the ground comes from
  const samples: LCH[] = [];
  let sumX = 0;
  let sumY = 0;

  for (let i = 0; i < pixels.length; i += channels) {
    if (channels === 4 && pixels[i + 3] < 128) continue;
    samples.push(rgbToOklch(pixels[i], pixels[i + 1], pixels[i + 2]));
  }
  const total = samples.length;
  const medianL = [...samples].sort((a, b) => a.l - b.l)[Math.floor(total / 2)]?.l ?? 0.5;

  const add = (bin: Bin, p: LCH) => {
    bin.weight++;
    bin.c += p.c;
    bin.l += p.l;
    bin.x += Math.cos((p.h * Math.PI) / 180);
    bin.y += Math.sin((p.h * Math.PI) / 180);
  };

  let chromatic = 0;
  for (const p of samples) {
    sumX += Math.cos((p.h * Math.PI) / 180) * p.c;
    sumY += Math.sin((p.h * Math.PI) / 180) * p.c;
    if (p.c < 0.02 || p.l < 0.08 || p.l > 0.97) continue;
    chromatic++;
    const index = Math.floor(p.h / (360 / BIN_COUNT)) % BIN_COUNT;
    add(bins[index], p);
    if (p.l <= medianL) add(shadowBins[index], p);
  }

  const hueOf = (b: Bin) => {
    const h = (Math.atan2(b.y, b.x) * 180) / Math.PI;
    return h < 0 ? h + 360 : h;
  };

  // Ground: the hue family that fills the image's shadows, which is where a
  // cover keeps its background. Neighboring bins are pooled so a diffuse
  // blue forest beats one concentrated patch of warm light.
  let ground: Bin | undefined;
  let groundScore = 0;
  for (let i = 0; i < BIN_COUNT; i++) {
    const pooled: Bin = { weight: 0, c: 0, l: 0, x: 0, y: 0 };
    for (const offset of [-2, -1, 0, 1, 2]) {
      const b = shadowBins[(i + offset + BIN_COUNT) % BIN_COUNT];
      pooled.weight += b.weight;
      pooled.c += b.c;
      pooled.l += b.l;
      pooled.x += b.x;
      pooled.y += b.y;
    }
    if (pooled.weight > groundScore) {
      groundScore = pooled.weight;
      ground = pooled;
    }
  }
  const neutral = !ground || chromatic / Math.max(1, total) < 0.08;
  const fallbackHue = ((Math.atan2(sumY, sumX) * 180) / Math.PI + 360) % 360;
  const hue = neutral || !ground ? fallbackHue : hueOf(ground);
  const groundChroma = neutral || !ground ? 0.01 : ground.c / ground.weight;

  // Accent: the most vivid color that is actually present, even if small (a red boat on teal water).
  let accentHue = hue;
  let accentChroma = Math.max(0.12, groundChroma);
  let best = -1;
  for (const b of bins) {
    if (b.weight === 0) continue;
    const share = b.weight / Math.max(1, total);
    if (share < 0.004) continue;
    const avgC = b.c / b.weight;
    // Favor colors that stand apart from the ground: the accent has to read against it.
    const distance = Math.abs(((hueOf(b) - hue + 540) % 360) - 180);
    const apart = neutral ? 1 : 1 + 4 * (distance / 180);
    const score = share ** 0.35 * avgC ** 2 * apart;
    if (score > best) {
      best = score;
      accentHue = hueOf(b);
      accentChroma = avgC;
    }
  }
  if (neutral) accentChroma = 0.02;

  const tint = neutral ? 0.008 : clamp(groundChroma * 0.6, 0.026, 0.07);

  // ----- dark: the screening room, lit in the cover's own color -----
  const dSurface: LCH = { l: 0.2, c: tint, h: hue };
  const dRaised: LCH = { l: 0.25, c: tint * 1.1, h: hue };
  const dLine: LCH = { l: 0.36, c: tint, h: hue };
  const dInk: LCH = untilContrast({ l: 0.95, c: 0.014, h: hue }, dSurface, 12, 1);
  const dMuted: LCH = untilContrast({ l: 0.74, c: Math.min(0.04, tint * 1.4), h: hue }, dRaised, TEXT_TARGET, 1);
  const dAccent: LCH = untilContrast({ l: 0.76, c: clamp(accentChroma * 1.15, 0.08, 0.19), h: accentHue }, dRaised, TEXT_TARGET, 1);
  const dOnAccent: LCH = contrast(dSurface, dAccent) >= 4.6 ? dSurface : untilContrast({ ...dSurface }, dAccent, 4.6, -1);

  // ----- light: the daylight press kit -----
  const lSurface: LCH = { l: 0.965, c: Math.min(0.022, tint * 0.6), h: hue };
  const lRaised: LCH = { l: 0.93, c: Math.min(0.03, tint * 0.8), h: hue };
  const lLine: LCH = { l: 0.85, c: Math.min(0.03, tint), h: hue };
  const lInk: LCH = untilContrast({ l: 0.22, c: Math.min(0.04, tint * 1.2), h: hue }, lSurface, 12, -1);
  const lMuted: LCH = untilContrast({ l: 0.46, c: Math.min(0.05, tint * 1.4), h: hue }, lRaised, TEXT_TARGET, -1);
  const lAccent: LCH = untilContrast({ l: 0.52, c: clamp(accentChroma * 1.1, 0.08, 0.17), h: accentHue }, lRaised, TEXT_TARGET, -1);
  const lOnAccent: LCH = contrast(lSurface, lAccent) >= 4.6 ? lSurface : { l: 0.99, c: 0, h: hue };

  return {
    hue,
    accentHue,
    dark: {
      surface: hex(dSurface),
      raised: hex(dRaised),
      line: hex(dLine),
      ink: hex(dInk),
      muted: hex(dMuted),
      accent: hex(dAccent),
      onAccent: hex(dOnAccent),
    },
    light: {
      surface: hex(lSurface),
      raised: hex(lRaised),
      line: hex(lLine),
      ink: hex(lInk),
      muted: hex(lMuted),
      accent: hex(lAccent),
      onAccent: hex(lOnAccent),
    },
  };
}

/** Inline style that seeds the page's CSS variables (see globals.css). */
export function paletteStyle(p: Palette): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [mode, scheme] of [["d", p.dark], ["l", p.light]] as const) {
    for (const [k, v] of Object.entries(scheme)) out[`--${mode}-${k}`] = v;
  }
  return out;
}

/** A calm default for when a cover cannot be read (bad URL, CORS). */
export const FALLBACK_PALETTE: Palette = paletteFromPixels(
  // two pixels: deep slate and a warm signal, enough to seed the math
  [40, 52, 64, 255, 40, 52, 64, 255, 40, 52, 64, 255, 226, 140, 64, 255],
);
