"use client";

import { useState } from "react";
import { Check, ShareNetwork } from "@phosphor-icons/react/ssr";

/** Native share sheet on phones; copies the link everywhere else. */
export function ShareButton({ title, text, url }: { title: string; text: string; url?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const href = url ?? window.location.href;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, text, url: href });
        return;
      } catch (err) {
        if ((err as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy this link", href);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex h-10 items-center gap-2 rounded-[2px] px-3 text-sm font-semibold text-ink transition-colors hover:bg-raised active:translate-y-px"
    >
      {copied ? <Check size={18} weight="bold" aria-hidden /> : <ShareNetwork size={18} aria-hidden />}
      <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}
