import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { paletteForCover } from "@/lib/palette.server";
import { getRelease, getReleases } from "@/lib/releases";
import { typeLabel, year } from "@/lib/format";

export const alt = "Release poster";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontDir = path.join(process.cwd(), "assets", "fonts");
const [display, medium, bold] = await Promise.all([
  readFile(path.join(fontDir, "SofiaSansExtraCondensed-ExtraBold.ttf")),
  readFile(path.join(fontDir, "SofiaSans-Medium.ttf")),
  readFile(path.join(fontDir, "SofiaSans-Bold.ttf")),
]);

export async function generateStaticParams() {
  return (await getReleases()).map((r) => ({ slug: r.slug }));
}

/** Satori reads PNG and JPEG, so covers (often WebP) are re-encoded first. */
async function coverDataUri(src: string, width: number, height: number) {
  const input = /^https?:\/\//.test(src)
    ? Buffer.from(await (await fetch(src)).arrayBuffer())
    : await readFile(path.join(process.cwd(), "public", src));
  const jpg = await sharp(input).resize(width * 2, height * 2, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

function titleSize(title: string) {
  if (title.length <= 8) return 168;
  if (title.length <= 14) return 132;
  if (title.length <= 22) return 104;
  if (title.length <= 34) return 82;
  return 64;
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const release = await getRelease((await params).slug);
  if (!release) return new Response("Not found", { status: 404 });

  const { dark } = await paletteForCover(release.keyArt ?? release.cover);
  const isFilm = release.type === "film";
  const art = isFilm ? { w: 420, h: 630 } : { w: 630, h: 630 };
  const cover = await coverDataUri(release.cover, art.w, art.h);
  // Skip a lead credit that only repeats the artist line (common for solo songs).
  const lead = release.credits.find(
    (c) => /direct|written|produc/i.test(c.role) && !(c.names.length === 1 && c.names[0] === release.artist),
  );

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: dark.surface, color: dark.ink }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover} width={art.w} height={art.h} alt="" style={{ objectFit: "cover" }} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "56px 60px 52px", minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "Display", fontSize: 30, letterSpacing: 5, textTransform: "uppercase" }}>Marquee</span>
            <span style={{ fontFamily: "Sans", fontWeight: 500, fontSize: 24, color: dark.muted }}>
              {typeLabel(release.type)}, {year(release.releaseDate)}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
            <div
              style={{
                fontFamily: "Display",
                fontSize: titleSize(release.title),
                lineHeight: 0.88,
                textTransform: "uppercase",
                letterSpacing: -1,
              }}
            >
              {release.title}
            </div>
            <div style={{ fontFamily: "Sans", fontWeight: 700, fontSize: 36, marginTop: 22 }}>{release.artist}</div>
            {lead ? (
              <div style={{ display: "flex", flexWrap: "wrap", fontFamily: "Display", fontSize: 26, marginTop: 30, textTransform: "uppercase", letterSpacing: 1 }}>
                <span style={{ color: dark.muted, marginRight: 10 }}>{lead.role}</span>
                <span>{lead.names.join(", ")}</span>
              </div>
            ) : null}
            <div style={{ display: "flex", alignItems: "center", marginTop: 30, borderTop: `2px solid ${dark.line}`, paddingTop: 24 }}>
              <span
                style={{
                  display: "flex",
                  background: dark.accent,
                  color: dark.onAccent,
                  fontFamily: "Sans",
                  fontWeight: 700,
                  fontSize: 26,
                  padding: "10px 22px",
                  borderRadius: 2,
                }}
              >
                {isFilm ? "Watch now" : "Listen now"}
              </span>
              {release.duration ? (
                <span style={{ fontFamily: "Sans", fontWeight: 500, fontSize: 26, color: dark.muted, marginLeft: 22 }}>{release.duration}</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Display", data: display, weight: 800, style: "normal" },
        { name: "Sans", data: medium, weight: 500, style: "normal" },
        { name: "Sans", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
