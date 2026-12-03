"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DeviceMobile, Monitor, Moon, Sun } from "@phosphor-icons/react/ssr";
import type { Palette } from "@/lib/palette";
import type { Release } from "@/lib/schema";
import { Segmented } from "./fields";

export type FrameMessage = { type: "marquee:render"; release: Release; palette: Palette; scheme: "dark" | "light" };

const DEVICES = {
  desktop: { width: 1366, height: 900 },
  mobile: { width: 390, height: 844 },
} as const;

/**
 * The preview is a real page in an iframe, so breakpoints, the ambient
 * backdrop and the lights-down mode behave exactly as they will when published.
 */
export function PreviewPane({ release, palette }: { release: Release; palette: Palette }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const [scheme, setScheme] = useState<"dark" | "light">("dark");
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const post = useCallback(() => {
    const msg: FrameMessage = { type: "marquee:render", release, palette, scheme };
    frameRef.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, [release, palette, scheme]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frameRef.current?.contentWindow && e.data?.type === "marquee:ready") {
        setReady(true);
        post();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [post]);

  useEffect(() => {
    if (ready) post();
  }, [ready, post]);

  const d = DEVICES[device];
  const frameW = device === "desktop" ? Math.max(d.width, box.w) : d.width;
  const scale = box.w && box.h ? Math.min(1, box.w / frameW, device === "mobile" ? box.h / d.height : 1) : 0;
  const frameH = device === "desktop" ? box.h / (scale || 1) : d.height;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold">
          Live preview <span className="font-normal text-muted">{scale ? `at ${Math.round(scale * 100)}%` : ""}</span>
        </p>
        <div className="flex gap-2">
          <Segmented
            size="sm"
            label="Preview size"
            value={device}
            onChange={setDevice}
            options={[
              { value: "desktop", label: "Desktop", icon: <Monitor size={16} aria-hidden /> },
              { value: "mobile", label: "Phone", icon: <DeviceMobile size={16} aria-hidden /> },
            ]}
          />
          <Segmented
            size="sm"
            label="Color scheme"
            value={scheme}
            onChange={setScheme}
            options={[
              { value: "dark", label: "Dark", icon: <Moon size={16} aria-hidden /> },
              { value: "light", label: "Light", icon: <Sun size={16} aria-hidden /> },
            ]}
          />
        </div>
      </div>

      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden rounded-[2px] border border-line bg-raised">
        <div
          className="absolute left-1/2 top-0 origin-top"
          style={{
            width: frameW,
            height: frameH,
            transform: `translateX(-50%) scale(${scale})`,
            visibility: scale ? "visible" : "hidden",
          }}
        >
          <iframe
            ref={frameRef}
            src="/studio/frame"
            title="Live preview of your release page"
            className={`size-full bg-surface transition-opacity duration-300 ${device === "mobile" ? "rounded-[2px] shadow-[0_0_0_1px_var(--line)]" : ""} ${ready ? "opacity-100" : "opacity-0"}`}
          />
        </div>
      </div>
    </div>
  );
}
