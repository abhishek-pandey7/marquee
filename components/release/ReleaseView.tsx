import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import type { Release } from "@/lib/schema";
import { paletteStyle, type Palette } from "@/lib/palette";
import { parseMedia } from "@/lib/embeds";
import { resolveLink } from "@/lib/platforms";
import { durationToSeconds, formatDate, typeLabel } from "@/lib/format";
import { Art } from "./Art";
import { AudioPlayer } from "./AudioPlayer";
import { CreditRoll } from "./CreditRoll";
import { InlineEmbed, ScreenPlayer } from "./EmbedPlayer";
import { PlatformMark } from "./PlatformMark";
import { ReleaseStatus } from "./ReleaseStatus";
import { ShareButton } from "./ShareButton";
import { UpcomingGate } from "./UpcomingGate";

type Props = {
  release: Release;
  palette: Palette;
  /**
   * "page": a published release. "preview": a shared preview link, no site links.
   * "frame": inside the studio's live preview, where sharing makes no sense.
   */
  context?: Context;
  /** Forces a scheme in previews; pages follow the visitor's system setting. */
  scheme?: "dark" | "light";
};

type Context = "page" | "preview" | "frame";

const nbsp = (s: string) => s.replace(/ /g, " ");

export function ReleaseView({ release, palette, context = "page", scheme }: Props) {
  const embed = parseMedia(release.media.url);
  const isFilm = release.type === "film";
  const art = release.keyArt ?? release.cover;

  return (
    <div
      className="theme-root relative isolate min-h-dvh overflow-x-clip bg-surface text-ink"
      style={paletteStyle(palette)}
      data-scheme={scheme}
    >
      <Ambient src={art} />
      <Header release={release} context={context} />

      <main id="top">
        {isFilm ? <FilmHero release={release} embed={embed} /> : <SongHero release={release} embed={embed} />}
        <Everywhere release={release} />
        <About release={release} />
        <Credits release={release} />
      </main>

      <Footer release={release} context={context} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Ambient({ src }: { src: string }) {
  return (
    <div className="ambient dimmable -z-10 h-[120dvh]" aria-hidden>
      <div className="drift">
        <Art src={src} alt="" fill sizes="320px" />
      </div>
    </div>
  );
}

function Header({ release, context }: { release: Release; context: Context }) {
  return (
    <header className="dimmable relative z-20">
      <nav className="mx-auto flex h-[var(--nav-h)] max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8" aria-label="Site">
        {context === "page" ? (
          <Link href="/" className="font-display text-xl font-extrabold uppercase tracking-[0.14em]">
            Marquee
          </Link>
        ) : (
          <span className="font-display text-xl font-extrabold uppercase tracking-[0.14em]">Marquee</span>
        )}
        <div className="flex items-center gap-1">
          {context === "page" ? (
            <Link href="/" className="hidden h-10 items-center rounded-[2px] px-3 text-sm font-semibold hover:bg-raised sm:inline-flex">
              All releases
            </Link>
          ) : null}
          {context !== "frame" ? (
            <ShareButton
              title={`${release.title} by ${release.artist}`}
              text={release.tagline ?? `${release.title}, ${typeLabel(release.type).toLowerCase()} by ${release.artist}`}
            />
          ) : null}
        </div>
      </nav>
    </header>
  );
}

function MetaLine({ release }: { release: Release }) {
  const parts = [release.genre ?? typeLabel(release.type), release.duration];
  return (
    <p className="text-muted">
      {parts.filter(Boolean).join(", ")}
      <span className="mx-2" aria-hidden>
        /
      </span>
      <ReleaseStatus releaseDate={release.releaseDate} />
    </p>
  );
}

function Billing({ release, limit = 9 }: { release: Release; limit?: number }) {
  const lead = release.credits[0];
  const rest = release.credits.slice(1, limit);
  return (
    <p className="billing mx-auto max-w-5xl text-[clamp(1rem,1.7vw,1.4rem)]" aria-hidden>
      <span className="name">{nbsp(release.artist)}</span> <span className="role">presents</span>{" "}
      {lead ? (
        <>
          <span className="role">{lead.role}</span> <span className="name">{lead.names.map(nbsp).join("  ")}</span>{" "}
        </>
      ) : null}
      <span className="name text-accent">&ldquo;{nbsp(release.title)}&rdquo;</span>{" "}
      {rest.map((c, i) => (
        <span key={`${c.role}-${i}`}>
          <span className="role">{nbsp(c.role)}</span> <span className="name">{c.names.map(nbsp).join("   ")}</span>{" "}
        </span>
      ))}
    </p>
  );
}

function FilmHero({ release, embed }: { release: Release; embed: ReturnType<typeof parseMedia> }) {
  return (
    <section className="relative px-4 pb-12 pt-2 md:px-8 md:pb-16" aria-labelledby="release-title">
      <div
        className="mx-auto"
        style={{ width: "max(min(100%, 36rem), min(100%, 75rem, calc((100dvh - var(--nav-h) - 16rem) * 16 / 9)))" }}
      >
        <div className="enter" style={{ "--i": 0 } as React.CSSProperties}>
          <ScreenPlayer
            embed={embed}
            poster={release.keyArt ?? release.cover}
            title={release.title}
            label={release.media.label ?? "Play trailer"}
            meta={release.duration}
          />
        </div>

        <div className="dimmable mt-6 grid gap-x-8 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <h1 id="release-title" className="type-display enter text-[clamp(3.25rem,8vw,6rem)]" style={{ "--i": 1 } as React.CSSProperties}>
            {release.title}
          </h1>
          <div className="enter flex flex-col gap-1 md:items-end md:pb-2 md:text-right" style={{ "--i": 2 } as React.CSSProperties}>
            <p className="text-lg font-semibold">{release.artist}</p>
            <MetaLine release={release} />
          </div>
        </div>

        {release.tagline ? (
          <p className="dimmable enter mt-4 max-w-[60ch] text-lg text-muted md:text-xl" style={{ "--i": 3 } as React.CSSProperties}>
            {release.tagline}
          </p>
        ) : null}

        <div className="dimmable enter mt-10 border-t border-line pt-6" style={{ "--i": 4 } as React.CSSProperties}>
          <Billing release={release} />
        </div>
      </div>
    </section>
  );
}

function SongHero({ release, embed }: { release: Release; embed: ReturnType<typeof parseMedia> }) {
  return (
    <section className="relative pb-12 pt-4 md:pb-16" aria-labelledby="release-title">
      <div className="mx-auto grid max-w-[1400px] items-end gap-8 px-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12 md:px-8 lg:gap-16">
        <div
          className="enter relative aspect-square w-full max-w-md md:w-[min(calc(100dvh-var(--nav-h)-15rem),42vw,36rem)] md:max-w-none"
          style={{ "--i": 0 } as React.CSSProperties}
        >
          <Art
            src={release.cover}
            alt={`Cover art for ${release.title}`}
            fill
            priority
            sizes="(min-width: 768px) 36rem, 100vw"
            className="rounded-[2px] object-cover shadow-[0_40px_90px_-40px_rgb(0_0_0/0.75)]"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 id="release-title" className="type-display enter text-[clamp(3.25rem,7vw,6rem)]" style={{ "--i": 1 } as React.CSSProperties}>
              {release.title}
            </h1>
            <div className="enter flex flex-col gap-1" style={{ "--i": 2 } as React.CSSProperties}>
              <p className="text-xl font-semibold md:text-2xl">{release.artist}</p>
              <MetaLine release={release} />
            </div>
          </div>

          <div className="enter" style={{ "--i": 3 } as React.CSSProperties}>
            <UpcomingGate release={release}>
              {embed.kind === "audio" ? (
                <AudioPlayer
                  src={embed.src}
                  peaks={release.media.peaks}
                  title={release.title}
                  artist={release.artist}
                  cover={release.cover}
                  durationHint={durationToSeconds(release.duration)}
                />
              ) : (
                <InlineEmbed embed={embed} title={release.title} />
              )}
            </UpcomingGate>
          </div>
        </div>
      </div>

      <div className="enter mx-auto mt-12 max-w-[1400px] px-4 md:px-8" style={{ "--i": 4 } as React.CSSProperties}>
        <div className="border-t border-line pt-6">
          <Billing release={release} limit={6} />
        </div>
      </div>
    </section>
  );
}

function Everywhere({ release }: { release: Release }) {
  if (release.links.length === 0) return null;
  const links = release.links.map((l) => resolveLink(l, release.type));
  return (
    <section id="everywhere" className="dimmable py-20 md:py-28" aria-labelledby="everywhere-title">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16 md:px-8">
        <h2 id="everywhere-title" className="type-display text-5xl md:text-7xl">
          {release.type === "film" ? "Watch it anywhere" : "Listen anywhere"}
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {links.map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 px-2 py-5 transition-colors duration-200 hover:bg-raised md:px-4"
              >
                <span className="text-ink">
                  <PlatformMark platform={link.platform} size={26} />
                </span>
                <span className="min-w-0 flex-1 truncate text-lg font-semibold md:text-xl">{link.name}</span>
                <span className="font-semibold text-accent">{link.verb}</span>
                <ArrowUpRight
                  size={20}
                  className="text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden
                />
                <span className="sr-only">(opens {link.name} in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function About({ release }: { release: Release }) {
  const paragraphs = (release.about ?? "").split(/\n{2,}/).filter(Boolean);
  const details: [string, string][] = [
    ["Released", formatDate(release.releaseDate)],
    [release.type === "film" ? "Runtime" : "Length", release.duration ?? ""],
    ["Genre", release.genre ?? ""],
    ["Made with", release.tools?.join(", ") ?? ""],
    ["ISRC", release.isrc ?? ""],
    ["License", release.license?.name ?? ""],
  ].filter(([, v]) => v) as [string, string][];

  if (paragraphs.length === 0 && !release.stills?.length && details.length === 0) return null;

  return (
    <section className="dimmable py-20 md:py-28" aria-labelledby="about-title">
      <div className="mx-auto max-w-[1400px] px-4 md:px-8">
        <h2 id="about-title" className="sr-only">
          About {release.title}
        </h2>
        {paragraphs.length ? (
          <div className="flex max-w-4xl flex-col gap-6">
            <p className="text-2xl leading-snug text-ink md:text-[2.1rem] md:leading-[1.25]">{paragraphs[0]}</p>
            {paragraphs.slice(1).map((p) => (
              <p key={p.slice(0, 24)} className="max-w-[62ch] text-lg text-muted">
                {p}
              </p>
            ))}
          </div>
        ) : null}
      </div>

      {release.stills?.length ? (
        <div className="mt-16">
          <ul
            className="strip flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:gap-4 md:px-8"
            tabIndex={0}
            aria-label={`Stills from ${release.title}`}
          >
            {release.stills.map((s) => (
              <li key={s.src} className="relative aspect-video w-[85vw] shrink-0 snap-center md:w-[min(62vw,56rem)]">
                <Art src={s.src} alt={s.alt} fill sizes="(min-width: 768px) 62vw, 85vw" className="rounded-[2px] object-cover" />
              </li>
            ))}
            <li className="w-px shrink-0" aria-hidden />
          </ul>
        </div>
      ) : null}

      {details.length ? (
        <dl className="mx-auto mt-16 grid max-w-[1400px] grid-cols-2 gap-x-8 gap-y-6 px-4 md:grid-cols-3 md:px-8 lg:grid-cols-6">
          {details.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="tabular text-lg font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}

function Credits({ release }: { release: Release }) {
  if (release.credits.length === 0) return null;
  return (
    <section className="dimmable py-20 md:py-28" aria-labelledby="credits-title">
      <div className="mx-auto max-w-[1400px] px-4 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="credits-title" className="type-display text-5xl md:text-7xl">
            Credits
          </h2>
          <CreditRoll
            title={release.title}
            artist={release.artist}
            credits={release.credits}
            closing={release.license ? `${release.license.attribution}. Released under ${release.license.name}.` : undefined}
          />
        </div>
        <dl className="mt-12 columns-1 gap-12 sm:columns-2 lg:columns-3">
          {release.credits.map((c, i) => (
            <div key={`${c.role}-${i}`} className="mb-7 break-inside-avoid">
              <dt className="font-display text-sm uppercase tracking-[0.1em] text-muted">{c.role}</dt>
              <dd className="mt-1 font-display text-2xl font-semibold uppercase leading-tight tracking-[0.01em]">
                {c.names.map((n) => (
                  <span key={n} className="block">
                    {n}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Footer({ release, context }: { release: Release; context: Context }) {
  return (
    <footer className="dimmable border-t border-line py-10">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 text-sm text-muted md:flex-row md:items-end md:justify-between md:px-8">
        <div className="flex max-w-2xl flex-col gap-1.5">
          {release.license ? (
            <p>
              {release.license.attribution}. Released under{" "}
              {release.license.url ? (
                <a href={release.license.url} className="underline hover:text-ink" target="_blank" rel="noopener noreferrer">
                  {release.license.name}
                </a>
              ) : (
                release.license.name
              )}
              .
            </p>
          ) : null}
          {release.coverCredit ? (
            <p>
              Cover photograph by{" "}
              {release.coverCredit.url ? (
                <a href={release.coverCredit.url} className="underline hover:text-ink" target="_blank" rel="noopener noreferrer">
                  {release.coverCredit.name}
                </a>
              ) : (
                release.coverCredit.name
              )}
              .
            </p>
          ) : null}
        </div>
        {context === "page" ? (
          <p>
            Page made with{" "}
            <Link href="/studio" className="font-semibold text-ink underline">
              Marquee
            </Link>
          </p>
        ) : null}
      </div>
    </footer>
  );
}
