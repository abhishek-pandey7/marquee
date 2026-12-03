"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ReleaseView } from "@/components/release/ReleaseView";
import { decodeShare } from "@/lib/draft";
import { FALLBACK_PALETTE, type Palette } from "@/lib/palette";
import { paletteFromImage } from "@/lib/palette.client";

/** A release carried entirely in the link: nothing is stored, nothing is published. */
export function SharedPreview() {
  const d = useSearchParams().get("d");
  const { release, error } = useMemo(() => (d ? decodeShare(d) : { error: "This link has no release in it." }), [d]);
  const [palette, setPalette] = useState<Palette | null>(null);

  useEffect(() => {
    if (!release) return;
    let live = true;
    paletteFromImage(release.keyArt ?? release.cover).then((r) => live && setPalette(r.palette));
    return () => {
      live = false;
    };
  }, [release]);

  if (!release) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-4">
        <h1 className="type-display text-6xl">Preview unavailable</h1>
        <p className="text-lg text-muted">{error}</p>
        <p>
          <Link href="/studio" className="font-semibold underline">
            Open the studio
          </Link>
        </p>
      </main>
    );
  }

  if (!palette) return <div className="min-h-dvh bg-surface" aria-busy />;

  return (
    <>
      <p className="relative z-40 bg-ink px-4 py-2 text-center text-sm font-semibold text-surface">
        Preview of an unpublished page. Only people with this link can see it.
      </p>
      <ReleaseView release={release} palette={palette ?? FALLBACK_PALETTE} context="preview" />
    </>
  );
}
