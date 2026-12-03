"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ArrowUp, Pause, Play, Warning } from "@phosphor-icons/react/ssr";
import { clock } from "@/lib/format";
import { Art } from "./Art";

const BARS = 160;

type Props = {
  src: string;
  peaks?: number[];
  title: string;
  artist: string;
  cover: string;
  /** Seconds, from the release file; shown until the browser reads the real length. */
  durationHint?: number;
};

function computePeaks(data: Float32Array, bars: number): number[] {
  const size = Math.max(1, Math.floor(data.length / bars));
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    let sum = 0;
    for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j++) sum += data[j] * data[j];
    out.push(Math.sqrt(sum / size));
  }
  const max = Math.max(...out, 1e-6);
  return out.map((v) => v / max);
}

const sameOrigin = (src: string) =>
  src.startsWith("/") || src.startsWith("blob:") || (typeof window !== "undefined" && src.startsWith(window.location.origin));

export function AudioPlayer({ src, peaks: givenPeaks, title, artist, cover, durationHint = 0 }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<SVGRectElement>(null);
  const miniBarRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const draggingRef = useRef(false);
  const analyserRef = useRef<{ ctx: AudioContext; analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> } | null>(null);
  const levelRef = useRef(0);
  const clipId = useId();

  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(durationHint);
  const [second, setSecond] = useState(0);
  const [decoded, setDecoded] = useState<number[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [inView, setInView] = useState(true);
  const [started, setStarted] = useState(false);

  const peaks = givenPeaks ?? decoded;
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // The mini player lives in the release's own theme root so it keeps the page palette,
  // but outside any animated ancestor that would trap position: fixed.
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);
  useEffect(() => {
    setPortalTarget(rootRef.current?.closest(".theme-root") ?? document.body);
  }, []);

  // No precomputed peaks (a file dropped into the builder): decode in the browser.
  useEffect(() => {
    if (givenPeaks) return;
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch(src, { signal: ctrl.signal });
        const buffer = await res.arrayBuffer();
        const ctx = new OfflineAudioContext(1, 1, 44100);
        const audio = await ctx.decodeAudioData(buffer);
        if (!ctrl.signal.aborted) setDecoded(computePeaks(audio.getChannelData(0), BARS));
      } catch {
        /* the bars stay as skeletons; playback still works */
      }
    })();
    return () => ctrl.abort();
  }, [src, givenPeaks]);

  // Visual progress runs on requestAnimationFrame and writes to the DOM directly.
  const paint = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const total = audio.duration || duration || 1;
    const ratio = Math.min(1, audio.currentTime / total);
    clipRef.current?.setAttribute("width", String(ratio * BARS));
    if (miniBarRef.current) miniBarRef.current.style.transform = `scaleX(${ratio})`;
    if (timeRef.current) timeRef.current.textContent = clock(audio.currentTime);

    const a = analyserRef.current;
    if (a) {
      a.analyser.getByteFrequencyData(a.data);
      let low = 0;
      for (let i = 1; i < 9; i++) low += a.data[i];
      const target = audio.paused ? 0 : low / (8 * 255);
      levelRef.current += (target - levelRef.current) * 0.12;
      document.documentElement.style.setProperty("--level", levelRef.current.toFixed(3));
    }
  }, [duration]);

  useEffect(() => {
    if (!playing) {
      paint();
      return;
    }
    let raf = 0;
    const loop = () => {
      paint();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, paint]);

  // Show the mini player once the main one scrolls away.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(
    () => () => {
      document.documentElement.style.setProperty("--level", "0");
      analyserRef.current?.ctx.close().catch(() => {});
    },
    [],
  );

  function attachAnalyser() {
    const audio = audioRef.current;
    if (!audio || analyserRef.current || !sameOrigin(src)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      const ctx = new AudioContext();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      analyserRef.current = { ctx, analyser, data: new Uint8Array(analyser.frequencyBinCount) };
    } catch {
      /* fine without it: the backdrop just keeps its slow drift */
    }
  }

  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    attachAnalyser();
    await analyserRef.current?.ctx.resume().catch(() => {});
    try {
      await audio.play();
      setStarted(true);
      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          artwork: [{ src: new URL(cover, window.location.href).href, sizes: "1200x1200" }],
        });
        navigator.mediaSession.setActionHandler("play", () => audio.play());
        navigator.mediaSession.setActionHandler("pause", () => audio.pause());
        navigator.mediaSession.setActionHandler("seekto", (d) => {
          if (d.seekTime !== undefined) audio.currentTime = d.seekTime;
        });
        navigator.mediaSession.setActionHandler("seekbackward", () => seekBy(-10));
        navigator.mediaSession.setActionHandler("seekforward", () => seekBy(10));
      }
    } catch {
      setFailed(true);
    }
  }

  function seekTo(seconds: number) {
    const audio = audioRef.current;
    if (!audio) return;
    const total = audio.duration || duration;
    if (!total) return;
    audio.currentTime = Math.min(total, Math.max(0, seconds));
    setSecond(Math.floor(audio.currentTime));
    paint();
  }

  function seekBy(delta: number) {
    seekTo((audioRef.current?.currentTime ?? 0) + delta);
  }

  function ratioAt(clientX: number) {
    const r = waveRef.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  }

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return;
    draggingRef.current = true;
    waveRef.current?.setPointerCapture(e.pointerId);
    seekTo(ratioAt(e.clientX) * (audioRef.current?.duration || duration));
  }

  function onPointerMove(e: React.PointerEvent) {
    const ratio = ratioAt(e.clientX);
    waveRef.current?.style.setProperty("--hover", String(ratio));
    const label = waveRef.current?.querySelector<HTMLElement>("[data-hover-time]");
    if (label) label.textContent = clock(ratio * (audioRef.current?.duration || duration));
    if (draggingRef.current) seekTo(ratio * (audioRef.current?.duration || duration));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const total = audioRef.current?.duration || duration;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => seekBy(-5),
      ArrowRight: () => seekBy(5),
      ArrowDown: () => seekBy(-5),
      ArrowUp: () => seekBy(5),
      PageDown: () => seekBy(-30),
      PageUp: () => seekBy(30),
      Home: () => seekTo(0),
      End: () => seekTo(total - 0.25),
      " ": () => void toggle(),
    };
    const action = keys[e.key];
    if (action) {
      e.preventDefault();
      action();
    }
  }

  const label = playing ? `Pause ${title}` : `Play ${title}`;
  const bars = peaks ?? Array.from({ length: BARS }, (_, i) => 0.25 + 0.2 * Math.abs(Math.sin(i * 0.7)));

  return (
    <div ref={rootRef} className="flex w-full flex-col gap-3">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const s = Math.floor(e.currentTarget.currentTime);
          if (s !== second) setSecond(s);
        }}
        onError={() => setFailed(true)}
      />

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={label}
          className="grid size-16 shrink-0 place-items-center rounded-[2px] bg-accent text-on-accent transition-transform duration-200 ease-out hover:scale-[1.03] active:scale-[0.97]"
        >
          {playing ? <Pause size={28} weight="fill" aria-hidden /> : <Play size={28} weight="fill" aria-hidden className="translate-x-px" />}
        </button>

        <div
          ref={waveRef}
          role="slider"
          tabIndex={0}
          aria-label={`Seek in ${title}`}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration) || 0}
          aria-valuenow={second}
          aria-valuetext={`${clock(second)} of ${clock(duration)}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (draggingRef.current = false)}
          onPointerCancel={() => (draggingRef.current = false)}
          onKeyDown={onKeyDown}
          className="group relative h-16 min-w-0 flex-1 cursor-pointer touch-none select-none rounded-[2px] outline-offset-4"
        >
          <svg viewBox={`0 0 ${BARS} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
            <defs>
              <clipPath id={clipId}>
                <rect ref={clipRef} x="0" y="0" width="0" height="100" />
              </clipPath>
            </defs>
            <g className={peaks ? "fill-muted/45" : "animate-pulse fill-muted/25"} shapeRendering="crispEdges">
              {bars.map((p, i) => {
                const h = Math.max(3, p * 94);
                return <rect key={i} x={i + 0.2} y={(100 - h) / 2} width={0.6} height={h} />;
              })}
            </g>
            <g clipPath={`url(#${clipId})`} className="fill-accent" shapeRendering="crispEdges">
              {bars.map((p, i) => {
                const h = Math.max(3, p * 94);
                return <rect key={i} x={i + 0.2} y={(100 - h) / 2} width={0.6} height={h} />;
              })}
            </g>
          </svg>
          {/* hover scrub head */}
          <div
            className="pointer-events-none absolute inset-y-0 w-px bg-ink opacity-0 transition-opacity duration-150 group-hover:opacity-70"
            style={{ left: "calc(var(--hover, 0) * 100%)" }}
            aria-hidden
          >
            <span
              data-hover-time
              className="tabular absolute -top-7 left-1/2 -translate-x-1/2 rounded-[2px] bg-ink px-1.5 py-0.5 text-xs font-semibold text-surface"
            />
          </div>
        </div>
      </div>

      <div className="tabular flex items-center justify-between pl-20 text-sm text-muted">
        <span>
          <span ref={timeRef}>0:00</span> / {clock(duration)}
        </span>
        {failed ? (
          <span className="flex items-center gap-1.5 text-ink" role="alert">
            <Warning size={16} aria-hidden /> This track did not load. Try a platform below.
          </span>
        ) : null}
      </div>

      {/* Mini player: slides up once you scroll past the main one while it plays.
          Portaled to <body> so no animated ancestor can trap its position: fixed. */}
      {mounted && portalTarget ? createPortal(
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-raised/95 backdrop-blur-md transition-[transform,visibility] duration-500 ease-out motion-reduce:transition-none ${
          started && !inView ? "visible translate-y-0" : "pointer-events-none invisible translate-y-full"
        }`}
        aria-hidden={!(started && !inView)}
      >
        <div className="absolute inset-x-0 top-0 h-0.5 bg-line">
          <div ref={miniBarRef} className="h-full origin-left bg-accent" style={{ transform: "scaleX(0)" }} />
        </div>
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-2.5 md:px-8">
          <Art src={cover} alt="" width={44} height={44} className="size-11 rounded-[2px] object-cover" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">{title}</p>
            <p className="truncate text-sm text-muted">{artist}</p>
          </div>
          <button
            type="button"
            onClick={() => rootRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
            tabIndex={started && !inView ? 0 : -1}
            className="hidden h-10 items-center gap-1.5 rounded-[2px] px-3 text-sm font-semibold hover:bg-surface sm:inline-flex"
          >
            <ArrowUp size={16} aria-hidden /> Back to player
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={label}
            tabIndex={started && !inView ? 0 : -1}
            className="grid size-11 place-items-center rounded-[2px] bg-accent text-on-accent active:scale-[0.97]"
          >
            {playing ? <Pause size={20} weight="fill" aria-hidden /> : <Play size={20} weight="fill" aria-hidden />}
          </button>
        </div>
      </div>,
      portalTarget,
      ) : null}
    </div>
  );
}
