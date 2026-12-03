"use client";

import { useEffect, useRef, useState } from "react";
import { Art } from "./Art";

type Still = { src: string; alt: string };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The stills strip. Scrolling the page runs the strip sideways to its last
 * frame before the page moves on, and back to the first on the way up: the
 * section pins while vertical scroll is spent as horizontal travel, so wheels,
 * trackpads, keys and touch all drive it. Reduced motion keeps a plain
 * swipeable strip.
 */
export function Stills({ stills, title }: { stills: Still[]; title: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  // Horizontal distance to travel, in px. null = not pinned (reduced motion, or it all fits).
  const [distance, setDistance] = useState<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const measure = () => {
      const v = viewport.current;
      const t = track.current;
      if (!v || !t) return;
      const d = Math.round(t.offsetWidth - v.clientWidth);
      setDistance(reduce.matches || d <= 0 ? null : d);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (viewport.current) ro.observe(viewport.current);
    if (track.current) ro.observe(track.current);
    reduce.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      reduce.removeEventListener("change", measure);
    };
  }, []);

  useEffect(() => {
    const t = track.current;
    if (distance === null) {
      if (t) t.style.transform = "";
      return;
    }
    let frame = 0;
    const paint = () => {
      frame = 0;
      const o = outer.current;
      if (!o || !t) return;
      const travel = o.offsetHeight - window.innerHeight;
      const p = travel > 0 ? Math.min(1, Math.max(0, -o.getBoundingClientRect().top / travel)) : 0;
      t.style.transform = `translate3d(${-p * distance}px, 0, 0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (counter.current) counter.current.textContent = `${pad(Math.round(p * (stills.length - 1)) + 1)} / ${pad(stills.length)}`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [distance, stills.length]);

  const pinned = distance !== null;

  return (
    <div ref={outer} className="relative" style={pinned ? { height: `calc(100dvh + ${distance}px)` } : undefined}>
      <div className={pinned ? "sticky top-0 flex h-dvh flex-col justify-center gap-8 overflow-hidden" : "flex flex-col gap-6"}>
        <div className="mx-auto flex w-full max-w-[1400px] items-end justify-between gap-6 px-4 md:px-8">
          <h3 className="type-display text-4xl md:text-5xl">Stills</h3>
          {pinned ? (
            <div className="flex items-center gap-4 text-sm text-muted" aria-hidden>
              <span ref={counter} className="tabular">
                01 / {pad(stills.length)}
              </span>
              <span className="relative h-0.5 w-24 overflow-hidden bg-line md:w-40">
                <span ref={bar} className="absolute inset-0 origin-left bg-accent" style={{ transform: "scaleX(0)" }} />
              </span>
            </div>
          ) : null}
        </div>
        <div
          ref={viewport}
          className={pinned ? "overflow-hidden" : "strip snap-x snap-mandatory overflow-x-auto"}
          tabIndex={pinned ? undefined : 0}
          role={pinned ? undefined : "region"}
          aria-label={pinned ? undefined : `Stills from ${title}, scroll sideways`}
        >
          <ul ref={track} className="flex w-max gap-3 px-4 will-change-transform md:gap-4 md:px-8" aria-label={`Stills from ${title}`}>
            {stills.map((s, i) => (
              <li key={s.src} className="relative aspect-video w-[85vw] shrink-0 snap-center md:w-[min(62vw,56rem)]">
                <Art
                  src={s.src}
                  alt={s.alt}
                  fill
                  sizes="(min-width: 768px) 62vw, 85vw"
                  loading={i === 0 ? "eager" : "lazy"}
                  className="rounded-[2px] object-cover"
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
