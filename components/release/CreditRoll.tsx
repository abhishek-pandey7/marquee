"use client";

import { useEffect, useRef, useState } from "react";
import { FilmReel, Pause, Play, X } from "@phosphor-icons/react/ssr";
import type { Credit } from "@/lib/schema";

/**
 * "Roll credits": the end-credits crawl, full screen. A native <dialog> gives
 * focus trapping and Escape for free. Reduced motion gets a still, scrollable list.
 */
export function CreditRoll({
  title,
  artist,
  credits,
  closing,
}: {
  title: string;
  artist: string;
  credits: Credit[];
  closing?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);

  const lines = credits.reduce((n, c) => n + 2 + c.names.length, 6);
  const duration = Math.max(20, Math.round(lines * 0.95));

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => {
          setPaused(false);
          setRun((r) => r + 1);
          setOpen(true);
        }}
        className="inline-flex h-11 items-center gap-2 rounded-[2px] border border-line px-4 font-semibold transition-colors hover:border-ink active:translate-y-px"
      >
        <FilmReel size={18} aria-hidden /> Roll credits
      </button>

      <dialog
        ref={ref}
        className="credit-roll"
        aria-label={`End credits for ${title}`}
        onClose={() => {
          setOpen(false);
          // Safari doesn't focus buttons on click, so the dialog has nothing to hand focus back to.
          trigger.current?.focus();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        {open ? (
          <div className="crawl-stage relative h-full overflow-hidden motion-reduce:overflow-y-auto" data-paused={paused}>
            <div className="fixed right-4 top-4 z-10 flex gap-2 md:right-8 md:top-6">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex h-10 items-center gap-1.5 rounded-[2px] bg-raised px-3 text-sm font-semibold motion-reduce:hidden"
              >
                {paused ? <Play size={16} weight="fill" aria-hidden /> : <Pause size={16} weight="fill" aria-hidden />}
                {paused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                autoFocus
                className="inline-flex h-10 items-center gap-1.5 rounded-[2px] bg-raised px-3 text-sm font-semibold"
              >
                <X size={16} weight="bold" aria-hidden /> Close
              </button>
            </div>

            <div
              key={run}
              className="crawl mx-auto flex max-w-3xl flex-col items-center gap-14 px-6 pb-[40dvh] text-center motion-reduce:py-24"
              style={{ "--crawl-duration": `${duration}s` } as React.CSSProperties}
              onAnimationEnd={() => setOpen(false)}
            >
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm text-muted">{artist} presents</p>
                <p className="type-display text-6xl md:text-8xl">{title}</p>
              </div>
              {credits.map((c, i) => (
                <div key={`${c.role}-${i}`} className="grid w-full grid-cols-1 gap-1 md:grid-cols-2 md:gap-8">
                  <p className="font-display text-base uppercase tracking-[0.08em] text-muted md:text-right">{c.role}</p>
                  <ul className="flex flex-col gap-1 md:text-left">
                    {c.names.map((n) => (
                      <li key={n} className="font-display text-2xl font-semibold uppercase tracking-[0.02em] md:text-3xl">
                        {n}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {closing ? <p className="max-w-md text-sm text-muted">{closing}</p> : null}
              <p className="type-display text-3xl text-accent">Fin</p>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
