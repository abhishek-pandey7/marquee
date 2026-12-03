"use client";

import type { ReactNode } from "react";
import type { Release } from "@/lib/schema";
import { Countdown, useReleaseClock } from "./ReleaseStatus";

/** Before release day a song shows the countdown (and pre-save) in place of its player. */
export function UpcomingGate({ release, children }: { release: Release; children: ReactNode }) {
  const { upcoming } = useReleaseClock(release.releaseDate);
  if (upcoming) {
    return <Countdown releaseDate={release.releaseDate} presaveUrl={release.presaveUrl} type={release.type} />;
  }
  return <>{children}</>;
}
