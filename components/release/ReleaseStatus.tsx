"use client";

import { useEffect, useState } from "react";
import { formatDate, releaseTime } from "@/lib/format";

const DAY = 86_400_000;

/**
 * Time-dependent UI is decided in the browser, never at build time, so a page
 * built before release day still flips to "Out now" on its own.
 */
export function useReleaseClock(releaseDate: string) {
  const [now, setNow] = useState<number | null>(null);
  const at = releaseTime({ releaseDate });

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const upcoming = at > Date.now();
    const id = window.setInterval(tick, upcoming ? 1000 : 60_000);
    return () => window.clearInterval(id);
  }, [at]);

  return {
    known: now !== null,
    upcoming: now !== null && at > now,
    fresh: now !== null && now >= at && now - at < 21 * DAY,
    remaining: now === null ? 0 : Math.max(0, at - now),
  };
}

export function ReleaseStatus({ releaseDate }: { releaseDate: string }) {
  const clock = useReleaseClock(releaseDate);
  const date = formatDate(releaseDate);
  if (!clock.known) return <span>{date}</span>;
  if (clock.upcoming) return <span>Premieres {date}</span>;
  if (clock.fresh) return <span>Out now</span>;
  return <span>Released {date}</span>;
}

export function Countdown({ releaseDate, presaveUrl, type }: { releaseDate: string; presaveUrl?: string; type: "song" | "film" }) {
  const { remaining } = useReleaseClock(releaseDate);
  const parts = [
    ["days", Math.floor(remaining / DAY)],
    ["hours", Math.floor((remaining % DAY) / 3_600_000)],
    ["minutes", Math.floor((remaining % 3_600_000) / 60_000)],
    ["seconds", Math.floor((remaining % 60_000) / 1000)],
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <dl className="flex gap-6" aria-label={`Premieres in ${parts.map(([u, v]) => `${v} ${u}`).join(", ")}`}>
        {parts.map(([unit, value]) => (
          <div key={unit} className="flex flex-col">
            <dt className="order-2 text-sm text-muted">{unit}</dt>
            <dd className="type-display tabular order-1 text-5xl md:text-6xl" aria-hidden>
              {String(value).padStart(2, "0")}
            </dd>
          </div>
        ))}
      </dl>
      {presaveUrl ? (
        <a
          href={presaveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 w-fit items-center rounded-[2px] bg-accent px-5 font-semibold text-on-accent transition-transform active:translate-y-px"
        >
          {type === "song" ? "Pre-save" : "Get notified"}
        </a>
      ) : null}
    </div>
  );
}
