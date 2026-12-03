import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getReleases } from "@/lib/releases";

export const alt = "Marquee: release pages for songs and short films";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const display = await readFile(path.join(process.cwd(), "assets", "fonts", "SofiaSansExtraCondensed-ExtraBold.ttf"));
const medium = await readFile(path.join(process.cwd(), "assets", "fonts", "SofiaSans-Medium.ttf"));

async function tile(src: string, w: number, h: number) {
  const jpg = await sharp(path.join(process.cwd(), "public", src)).resize(w * 2, h * 2, { fit: "cover" }).jpeg({ quality: 80 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

export default async function Image() {
  const releases = (await getReleases()).filter((r) => r.cover.startsWith("/")).slice(0, 4);
  const W = 156;
  const tiles = await Promise.all(
    releases.map(async (r) => {
      const h = r.type === "film" ? Math.round(W * 1.5) : W;
      return { src: await tile(r.cover, W, h), h };
    }),
  );

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#14161c", color: "#eef0f4", padding: 56 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 420, flexShrink: 0 }}>
          <span style={{ fontFamily: "Display", fontSize: 30, letterSpacing: 5, textTransform: "uppercase" }}>Marquee</span>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "Display", fontSize: 120, lineHeight: 0.86, textTransform: "uppercase" }}>Now showing</span>
            <span style={{ fontFamily: "Sans", fontSize: 26, color: "#a3a9b7", marginTop: 24, lineHeight: 1.35, maxWidth: 360 }}>
              Release pages that take their colors from the artwork.
            </span>
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, gap: 14, alignItems: "flex-end", justifyContent: "flex-end" }}>
          {tiles.map((t, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={t.src} width={W} height={t.h} alt="" style={{ objectFit: "cover", borderRadius: 2 }} />
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Display", data: display, weight: 800, style: "normal" },
        { name: "Sans", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
