import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReleaseView } from "@/components/release/ReleaseView";
import { isoDuration } from "@/lib/format";
import { paletteForCover } from "@/lib/palette.server";
import { getRelease, getReleases } from "@/lib/releases";
import type { Release } from "@/lib/schema";

// Each release is its own world (palette, layout, media), so there is no shared
// shell worth prefetching across slugs. Every slug is prerendered at build time.
export const instant = false;

export async function generateStaticParams() {
  return (await getReleases()).map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const release = await getRelease((await params).slug);
  if (!release) return {};
  const description = release.tagline ?? `${release.title} by ${release.artist}`;
  return {
    title: `${release.title} by ${release.artist}`,
    description,
    openGraph: {
      title: release.title,
      description,
      type: release.type === "film" ? "video.movie" : "music.song",
    },
    twitter: { card: "summary_large_image", title: release.title, description },
  };
}

function jsonLd(release: Release) {
  const common = {
    "@context": "https://schema.org",
    name: release.title,
    datePublished: release.releaseDate,
    image: release.cover,
    duration: isoDuration(release.duration),
    genre: release.genre,
    license: release.license?.url,
  };
  if (release.type === "film") {
    const director = release.credits.find((c) => /direct/i.test(c.role));
    return {
      ...common,
      "@type": "Movie",
      productionCompany: { "@type": "Organization", name: release.artist },
      director: director?.names.map((name) => ({ "@type": "Person", name })),
      trailer: { "@type": "VideoObject", name: release.title, embedUrl: release.media.url, thumbnailUrl: release.keyArt ?? release.cover, uploadDate: release.releaseDate },
    };
  }
  return {
    ...common,
    "@type": "MusicRecording",
    byArtist: { "@type": "MusicGroup", name: release.artist },
    isrcCode: release.isrc,
  };
}

export default async function ReleasePage({ params }: PageProps<"/[slug]">) {
  const release = await getRelease((await params).slug);
  if (!release) notFound();
  const palette = await paletteForCover(release.keyArt ?? release.cover);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(release)).replace(/</g, "\\u003c") }}
      />
      <ReleaseView release={release} palette={palette} />
    </>
  );
}
