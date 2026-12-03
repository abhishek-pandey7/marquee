import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/ssr";
import { Art } from "@/components/release/Art";
import { paletteStyle } from "@/lib/palette";
import { paletteForCover } from "@/lib/palette.server";
import { getReleases } from "@/lib/releases";
import { typeLabel, year } from "@/lib/format";

export default async function Home() {
  const releases = await getReleases();
  const withPalettes = await Promise.all(
    releases.map(async (r) => ({ release: r, palette: await paletteForCover(r.keyArt ?? r.cover) })),
  );

  return (
    <div className="min-h-dvh">
      <header>
        <nav className="mx-auto flex h-[var(--nav-h)] max-w-[1400px] items-center justify-between px-4 md:px-8" aria-label="Site">
          <Link href="/" className="font-display text-xl font-extrabold uppercase tracking-[0.14em]">
            Marquee
          </Link>
          <Link href="/studio" className="inline-flex h-10 items-center gap-2 rounded-[2px] px-3 text-sm font-semibold hover:bg-raised">
            Make a release page <ArrowRight size={16} aria-hidden />
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-[1400px] px-4 pb-10 pt-12 md:px-8 md:pb-14 md:pt-20" aria-labelledby="home-title">
          <h1 id="home-title" className="type-display enter max-w-4xl text-[clamp(3.5rem,9vw,6rem)]">
            Now showing
          </h1>
          <p className="enter mt-5 max-w-[46ch] text-lg text-muted md:text-xl" style={{ "--i": 1 } as React.CSSProperties}>
            Every release gets its own page, colored from its own artwork. Pick one, or make the next.
          </p>
        </section>

        <section aria-label="Releases" className="mx-auto max-w-[1400px] px-4 pb-24 md:px-8">
          <ul className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {withPalettes.map(({ release, palette }, i) => (
              <li key={release.slug} className="enter" style={{ "--i": i + 2 } as React.CSSProperties}>
                <Link
                  href={`/${release.slug}`}
                  className="theme-root group flex h-full flex-col gap-5 rounded-[2px] bg-surface p-4 text-ink transition-transform duration-500 ease-out hover:-translate-y-1.5 md:p-5"
                  style={paletteStyle(palette)}
                >
                  <div className={`relative w-full overflow-hidden rounded-[2px] ${release.type === "film" ? "aspect-[2/3]" : "aspect-square"}`}>
                    <Art
                      src={release.cover}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      priority={i < 2}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h2 className="type-display text-4xl">{release.title}</h2>
                    <p className="text-sm text-muted">
                      {release.artist}, {typeLabel(release.type).toLowerCase()}, {year(release.releaseDate)}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
                    <span className="flex gap-1.5" aria-hidden>
                      {["var(--surface)", "var(--raised)", "var(--accent)", "var(--ink)"].map((c) => (
                        <span key={c} className="size-4 rounded-full ring-1 ring-line" style={{ background: c }} />
                      ))}
                    </span>
                    <span className="text-sm font-semibold text-accent">
                      {release.type === "film" ? "Watch" : "Listen"}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-line px-4 py-10 md:px-8">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 text-sm text-muted md:flex-row md:justify-between">
          <p>Demo releases are open-licensed work by Blender Studio and Kevin MacLeod, used under CC BY 4.0 with credit on each page.</p>
          <p>
            <Link href="/studio" className="font-semibold text-ink underline">
              Make a release page
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
