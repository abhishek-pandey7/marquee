"use client";

import { useRef, useState } from "react";
import { FileAudio, ImageSquare, UploadSimple, X } from "@phosphor-icons/react/ssr";
import { parseMedia } from "@/lib/embeds";
import { contrastHex, type Palette } from "@/lib/palette";
import { imageFileToDataUrl } from "@/lib/palette.client";
import { Button, Field, inputClass } from "./fields";

export function ImageInput({
  label,
  hint,
  value,
  onChange,
  error,
  shape,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  shape: "square" | "poster" | "wide";
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [readError, setReadError] = useState<string>();
  const uploaded = value.startsWith("data:");

  async function take(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setReadError("That file isn't an image. Try a JPG, PNG or WebP.");
      return;
    }
    setBusy(true);
    setReadError(undefined);
    try {
      onChange(await imageFileToDataUrl(file, shape === "wide" ? 1600 : 1200));
    } catch {
      setReadError("Couldn't read that image. Try exporting it again as JPG or PNG.");
    } finally {
      setBusy(false);
    }
  }

  const aspect = shape === "square" ? "aspect-square" : shape === "poster" ? "aspect-[2/3]" : "aspect-video";

  return (
    <Field label={label} hint={hint} error={error ?? readError}>
      {({ id, describedBy, invalid }) => (
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              take(e.dataTransfer.files[0]);
            }}
            className={`relative grid ${aspect} w-full place-items-center overflow-hidden rounded-[2px] border border-dashed bg-raised text-muted transition-colors ${
              dragging ? "border-accent text-accent" : "border-line hover:border-muted"
            } ${busy ? "animate-pulse" : ""}`}
            aria-label={value ? `Replace ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
          >
            {value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="" className="absolute inset-0 size-full object-cover" />
            ) : (
              <ImageSquare size={28} aria-hidden />
            )}
          </button>
          <div className="flex min-w-0 flex-col gap-2">
            <input
              id={id}
              value={uploaded ? "" : value}
              onChange={(e) => onChange(e.target.value)}
              inputMode="url"
              placeholder={uploaded ? "Uploaded from this device" : "Paste an image URL"}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className={`${inputClass} h-11`}
            />
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => fileRef.current?.click()} disabled={busy}>
                <UploadSimple size={16} aria-hidden /> {value ? "Replace" : "Upload"}
              </Button>
              {value ? (
                <Button variant="ghost" onClick={() => onChange("")}>
                  <X size={16} aria-hidden /> Remove
                </Button>
              ) : null}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                take(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      )}
    </Field>
  );
}

const KIND_HINT: Record<string, string> = {
  youtube: "YouTube video. Plays on a lights-down screen, and nothing from YouTube loads until someone presses play.",
  vimeo: "Vimeo video. Plays on a lights-down screen.",
  spotify: "Spotify embed. Plays inline for listeners signed in to Spotify.",
  soundcloud: "SoundCloud embed. Plays inline.",
  audio: "Audio file. Plays in the waveform player, with a mini player that follows the visitor down the page.",
  unknown: "Marquee can't play this link on the page, so it becomes a button that opens it.",
};

export function MediaInput({
  type,
  value,
  fileName,
  onChange,
  onFile,
  error,
}: {
  type: "song" | "film";
  value: string;
  fileName?: string;
  onChange: (value: string) => void;
  onFile: (file: File) => void;
  error?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const local = value.startsWith("blob:");
  const kind = value.trim() ? parseMedia(value).kind : null;
  const hint = kind
    ? KIND_HINT[kind]
    : type === "film"
      ? "A YouTube or Vimeo link to the trailer or the film."
      : "Upload the track, or paste a Spotify, SoundCloud or YouTube link.";

  return (
    <Field label={type === "film" ? "Trailer or film" : "Track"} hint={hint} error={error}>
      {({ id, describedBy, invalid }) => (
        <div className="flex flex-col gap-2">
          {local ? (
            <div className="flex h-11 items-center gap-3 rounded-[2px] border border-line bg-raised px-3">
              <FileAudio size={18} className="shrink-0 text-accent" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{fileName ?? "Audio file"}</span>
              <button type="button" onClick={() => onChange("")} className="text-sm font-semibold text-muted hover:text-ink">
                Remove
              </button>
            </div>
          ) : (
            <input
              id={id}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              inputMode="url"
              placeholder={type === "film" ? "https://www.youtube.com/watch?v=..." : "https://open.spotify.com/track/... or /releases/slug/track.mp3"}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className={`${inputClass} h-11`}
            />
          )}
          {type === "song" ? (
            <div>
              <Button onClick={() => fileRef.current?.click()}>
                <UploadSimple size={16} aria-hidden /> {local ? "Replace audio file" : "Upload audio file"}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onFile(f);
                  e.target.value = "";
                }}
              />
            </div>
          ) : null}
        </div>
      )}
    </Field>
  );
}

/** Shows the colors the page will wear, with the contrast each pair reaches. */
export function PaletteStrip({ palette, readable, source }: { palette: Palette; readable: boolean; source: string }) {
  const s = palette.dark;
  const swatches = [
    { name: "Ground", hex: s.surface },
    { name: "Raised", hex: s.raised },
    { name: "Accent", hex: s.accent, ratio: contrastHex(s.accent, s.raised) },
    { name: "Text", hex: s.ink, ratio: contrastHex(s.ink, s.surface) },
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">Page colors</p>
      <ul className="grid grid-cols-4 gap-2">
        {swatches.map((sw) => (
          <li key={sw.name} className="flex flex-col gap-1.5">
            <span className="h-10 rounded-[2px] ring-1 ring-line ring-inset" style={{ background: sw.hex }} />
            <span className="text-xs font-semibold">{sw.name}</span>
            <span className="tabular text-xs text-muted">
              {sw.hex}
              {sw.ratio ? ` · ${sw.ratio.toFixed(1)}:1` : ""}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">
        {source
          ? readable
            ? "Taken from your artwork, then nudged until every pairing passes WCAG AA, in dark and light."
            : "This image host doesn't allow reading its pixels, so the preview uses house colors. Published pages read the image on the server, so they still get its colors."
          : "Add artwork and the page takes its colors from it."}
      </p>
    </div>
  );
}
