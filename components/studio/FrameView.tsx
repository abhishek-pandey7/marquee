"use client";

import { useEffect, useState } from "react";
import { ReleaseView } from "@/components/release/ReleaseView";
import type { FrameMessage } from "./PreviewPane";

/** Runs inside the studio's preview iframe and renders whatever the builder sends. */
export function FrameView() {
  const [state, setState] = useState<FrameMessage | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type === "marquee:render") setState(e.data as FrameMessage);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "marquee:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!state) return <div className="min-h-dvh bg-surface" />;
  return <ReleaseView release={state.release} palette={state.palette} scheme={state.scheme} context="frame" />;
}
