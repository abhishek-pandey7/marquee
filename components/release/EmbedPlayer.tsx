"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Lightbulb, Play, X } from "@phosphor-icons/react/ssr";
import type { Embed } from "@/lib/embeds";
import { Art } from "./Art";

const setTheater = (on: boolean) => {
  if (on) document.documentElement.dataset.theater = "on";
  else delete document.documentElement.dataset.theater;
};

const PLATFORM_NAME: Record<string, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  spotify: "Spotify",
  soundcloud: "SoundCloud",
};

/**
 * The film screen. Shows the key art until the visitor presses play, so no
 * third-party script loads with the page. Playing dims the rest of the room.
 */
export function ScreenPlayer({
  embed,
  poster,
  title,
  label = "Play trailer",
  meta,
  children,
}: {
  embed: Embed;
  poster: string;
  title: string;
  label?: string;
  meta?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [lit, setLit] = useState(true);

  const close = () => {
    restoreFocus.current = true;
    setPlaying(false);
    setLit(true);
  };

  // Scrolling the screen out of view only brings the lights up; the film keeps playing.
  useEffect(() => {
    if (!playing) return;
    const el = ref.current;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.4) setLit(true);
    }, { threshold: [0, 0.4, 1] });
    if (el) io.observe(el);
    return () => io.disconnect();
  }, [playing]);

  // With the lights down the screen behaves like a lightbox: a click anywhere
  // outside it, or Escape, closes the player. That first click only closes;
  // it doesn't also press whatever sits in the dark underneath.
  useEffect(() => {
    if (!playing || lit) return;
    const onClick = (e: MouseEvent) => {
      if (boxRef.current?.contains(e.target as Node)) return;
      e.preventDefault();
      e.stopPropagation();
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [playing, lit]);

  useEffect(() => {
    if (!playing && restoreFocus.current) {
      restoreFocus.current = false;
      playRef.current?.focus({ preventScroll: true });
    }
  }, [playing]);

  useEffect(() => {
    setTheater(playing && !lit);
    return () => setTheater(false);
  }, [playing, lit]);

  const playable = embed.kind === "youtube" || embed.kind === "vimeo";

  if (!playable) {
    const href = "watchUrl" in embed ? embed.watchUrl : "url" in embed ? embed.url : "#";
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        <Art src={poster} alt="" fill priority sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        {children}
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-5 right-5 inline-flex h-12 items-center gap-2 rounded-[2px] bg-accent px-5 font-semibold text-on-accent"
        >
          Watch <ArrowUpRight size={18} aria-hidden />
        </a>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="flex flex-col gap-3">
      <div ref={ref} className="relative z-10 aspect-video w-full overflow-hidden bg-black shadow-[0_30px_80px_-30px_rgb(0_0_0/0.7)]">
        {playing ? (
          <iframe
            src={embed.src}
            title={`${title} on ${PLATFORM_NAME[embed.kind]}`}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            ref={playRef}
            type="button"
            onClick={() => {
              setPlaying(true);
              setLit(false);
            }}
            className="group absolute inset-0 block size-full text-left"
            aria-label={`${label}: ${title}`}
          >
            <Art
              src={poster}
              alt=""
              fill
              priority
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" aria-hidden />
            {children}
            <span className="absolute bottom-4 right-4 inline-flex h-12 items-center gap-2.5 rounded-[2px] bg-accent pl-4 pr-5 font-semibold text-on-accent transition-transform duration-200 group-hover:-translate-y-0.5 group-active:translate-y-px md:bottom-6 md:right-6 md:h-14 md:text-lg">
              <Play size={22} weight="fill" aria-hidden />
              {label}
              {meta ? <span className="tabular font-normal opacity-75">{meta}</span> : null}
            </span>
          </button>
        )}
      </div>
      {playing ? (
        <div className="flex items-center justify-between gap-4 text-sm text-muted">
          <span>{lit ? "Lights are up. The film keeps playing." : "Click outside the screen or press Esc to close."}</span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setLit((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[2px] px-2.5 font-semibold text-ink hover:bg-raised"
            >
              <Lightbulb size={16} weight={lit ? "fill" : "regular"} aria-hidden />
              {lit ? "Lights down" : "Lights up"}
            </button>
            <button
              type="button"
              onClick={close}
              className="inline-flex h-9 items-center gap-1.5 rounded-[2px] px-2.5 font-semibold text-ink hover:bg-raised"
            >
              <X size={16} weight="bold" aria-hidden />
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Compact facade for a song whose player lives on Spotify, SoundCloud or YouTube. */
export function InlineEmbed({ embed, title }: { embed: Embed; title: string }) {
  const [open, setOpen] = useState(false);
  if (embed.kind === "audio" || embed.kind === "unknown") return null;
  const height = embed.kind === "spotify" ? 152 : embed.kind === "soundcloud" ? 166 : undefined;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-16 w-fit items-center gap-3 rounded-[2px] bg-accent pl-5 pr-6 text-lg font-semibold text-on-accent transition-transform active:translate-y-px"
      >
        <Play size={26} weight="fill" aria-hidden /> Play on {PLATFORM_NAME[embed.kind]}
      </button>
    );
  }
  return (
    <iframe
      src={embed.src}
      title={`${title} on ${PLATFORM_NAME[embed.kind]}`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write"
      loading="lazy"
      className={height ? "w-full rounded-[2px]" : "aspect-video w-full"}
      style={height ? { height } : undefined}
    />
  );
}
