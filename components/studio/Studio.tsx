"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Copy, DownloadSimple, FilmSlate, LinkSimple, MusicNotes, Check, ArrowCounterClockwise } from "@phosphor-icons/react/ssr";
import {
  draftFromRelease,
  emptyDraft,
  encodeShare,
  previewFromDraft,
  slugify,
  validateDraft,
  type Draft,
  type FieldKey,
  type Issues,
} from "@/lib/draft";
import { FALLBACK_PALETTE, type Palette } from "@/lib/palette";
import { paletteFromImage } from "@/lib/palette.client";
import { peaksFromAudio } from "@/lib/peaks";
import type { Release } from "@/lib/schema";
import { ImageInput, MediaInput, PaletteStrip } from "./assets";
import { Button, Section, Segmented, TextArea, TextField } from "./fields";
import { PreviewPane } from "./PreviewPane";
import { CreditRows, LinkRows, StillRows } from "./rows";

const STORAGE_KEY = "marquee:studio:draft";

const subscribeNoop = () => () => {};

/** The builder reads localStorage on first render, so it only renders in the browser. */
export function Studio({ examples }: { examples: Release[] }) {
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  if (!hydrated) return <StudioSkeleton />;
  return <Builder examples={examples} />;
}

function StudioSkeleton() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]" aria-busy>
      <div className="flex flex-col gap-6 px-4 pt-24 md:px-8">
        {[40, 70, 70, 120, 70].map((h, i) => (
          <div key={i} className="animate-pulse rounded-[2px] bg-raised" style={{ height: h }} />
        ))}
      </div>
      <div className="hidden p-6 lg:block">
        <div className="h-full animate-pulse rounded-[2px] bg-raised" />
      </div>
    </main>
  );
}

function localDate(offsetDays: number) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function loadDraft(): { draft: Draft; droppedAudio: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Draft | null;
    if (saved?.v === 1) {
      // A file picked last session can't come back: blob URLs die with the tab.
      const droppedAudio = saved.mediaUrl.startsWith("blob:");
      return { draft: droppedAudio ? { ...saved, mediaUrl: "", peaks: undefined } : saved, droppedAudio };
    }
  } catch {
    /* fall through to a fresh draft */
  }
  return { draft: emptyDraft(localDate(14)), droppedAudio: false };
}

type Status = { tone: "info" | "ok" | "error"; text: string; action?: { label: string; run: () => void } } | null;

function Builder({ examples }: { examples: Release[] }) {
  const [initial] = useState(loadDraft);
  const [draft, setDraft] = useState<Draft>(initial.draft);
  const [showAll, setShowAll] = useState(false);
  const [status, setStatus] = useState<Status>(
    initial.droppedAudio ? { tone: "info", text: "Your draft is back. Pick the audio file again, since browsers don't keep files between visits." } : null,
  );
  const [art, setArt] = useState<{ src: string; palette: Palette; readable: boolean }>({ src: "", palette: FALLBACK_PALETTE, readable: false });
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [saved, setSaved] = useState<"saved" | "full" | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const film = draft.type === "film";
  const artSrc = (film ? draft.keyArt || draft.cover : draft.cover).trim();

  /* ---- derived ---- */
  const { release, issues } = useMemo(() => validateDraft(draft), [draft]);
  const preview = useMemo(() => previewFromDraft(draft), [draft]);
  const issueCount = Object.keys(issues).length;
  const visible: Issues = useMemo(() => {
    if (showAll) return issues;
    // While typing, only flag fields that have something in them.
    const out: Issues = {};
    for (const [key, msg] of Object.entries(issues)) {
      const value = key in draft ? draft[key as FieldKey] : "x";
      if (typeof value === "string" && value.trim()) out[key] = msg;
    }
    return out;
  }, [issues, showAll, draft]);

  /* ---- effects ---- */
  useEffect(() => {
    let live = true;
    const run = async () => {
      const result = artSrc ? await paletteFromImage(artSrc) : { palette: FALLBACK_PALETTE, readable: false };
      if (live) setArt({ src: artSrc, ...result });
    };
    const id = window.setTimeout(run, artSrc.startsWith("http") ? 350 : 0);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [artSrc]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
        setSaved("saved");
      } catch {
        setSaved("full");
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [draft]);

  /* ---- editing ---- */
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => {
      const next = { ...d, [key]: value };
      if (key === "title" && !d.slugEdited) next.slug = slugify(value as string);
      if (key === "slug") next.slugEdited = true;
      return next;
    });
  }

  function switchType(type: Draft["type"]) {
    setDraft((d) => {
      const credits = d.credits.map((c, i) =>
        i === 0 && !c.names.trim() ? { ...c, role: type === "film" ? "Directed by" : "Written and produced by" } : c,
      );
      return { ...d, type, credits };
    });
  }

  async function takeAudio(file: File) {
    setAudioFile(file);
    const url = URL.createObjectURL(file);
    setDraft((d) => {
      if (d.mediaUrl.startsWith("blob:")) URL.revokeObjectURL(d.mediaUrl);
      return { ...d, mediaUrl: url, peaks: undefined };
    });
    setStatus({ tone: "info", text: `Reading ${file.name}…` });
    try {
      const peaks = await peaksFromAudio(await file.arrayBuffer());
      setDraft((d) => (d.mediaUrl === url ? { ...d, peaks } : d));
      setStatus(null);
    } catch {
      setStatus({ tone: "error", text: "That file wouldn't decode in this browser. MP3 or M4A work everywhere." });
    }
  }

  function loadExample(slug: string) {
    const ex = examples.find((e) => e.slug === slug);
    if (!ex) return;
    const before = draft;
    setDraft(draftFromRelease(ex));
    setShowAll(false);
    setStatus({ tone: "info", text: `Loaded ${ex.title}.`, action: { label: "Undo", run: () => (setDraft(before), setStatus(null)) } });
  }

  function startOver() {
    const before = draft;
    setDraft(emptyDraft(localDate(14)));
    setShowAll(false);
    setStatus({ tone: "info", text: "Started a blank release.", action: { label: "Undo", run: () => (setDraft(before), setStatus(null)) } });
  }

  /* ---- export ---- */
  function requireValid(): Release | null {
    if (release) return release;
    setShowAll(true);
    setStatus({ tone: "error", text: `${issueCount} ${issueCount === 1 ? "field needs" : "fields need"} a look before this can go out.` });
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
    return null;
  }

  /** Files that live only in this browser become paths under public/releases/<slug>/. */
  function forRepo(r: Release) {
    const files: { name: string; blob: Promise<Blob> }[] = [];
    const out: Release = structuredClone(r);
    const dir = `/releases/${r.slug}`;
    if (out.cover.startsWith("data:")) {
      files.push({ name: "cover.jpg", blob: fetch(out.cover).then((res) => res.blob()) });
      out.cover = `${dir}/cover.jpg`;
    }
    if (out.keyArt?.startsWith("data:")) {
      files.push({ name: "key.jpg", blob: fetch(out.keyArt).then((res) => res.blob()) });
      out.keyArt = `${dir}/key.jpg`;
    }
    if (out.media.url.startsWith("blob:") && audioFile) {
      const ext = audioFile.name.split(".").pop()?.toLowerCase() || "mp3";
      files.push({ name: `track.${ext}`, blob: Promise.resolve(audioFile) });
      out.media.url = `${dir}/track.${ext}`;
    }
    return { json: JSON.stringify(out, null, 2) + "\n", files };
  }

  async function download() {
    const r = requireValid();
    if (!r) return;
    const { json, files } = forRepo(r);
    save(new Blob([json], { type: "application/json" }), `${r.slug}.json`);
    for (const f of files) save(await f.blob, f.name);
    setStatus({
      tone: "ok",
      text: files.length
        ? `Downloaded. Put ${r.slug}.json in content/releases/ and ${files.map((f) => f.name).join(", ")} in public/releases/${r.slug}/, then push. The page builds on the next deploy.`
        : `Downloaded. Put ${r.slug}.json in content/releases/ and push. The page builds on the next deploy.`,
    });
  }

  async function copyJson() {
    const r = requireValid();
    if (!r) return;
    const { json, files } = forRepo(r);
    await navigator.clipboard.writeText(json);
    setStatus({
      tone: "ok",
      text: files.length
        ? `JSON copied. Your uploaded files aren't in it, so use Download to get them too.`
        : `JSON copied. Save it as content/releases/${r.slug}.json.`,
    });
  }

  async function shareLink() {
    const r = requireValid();
    if (!r) return;
    if (r.media.url.startsWith("blob:")) {
      setStatus({
        tone: "error",
        text: "A preview link can't carry an audio file from this device. Paste a hosted link to the track (a private SoundCloud link works) and try again.",
      });
      return;
    }
    const url = `${window.location.origin}/preview?d=${encodeShare(r)}`;
    await navigator.clipboard.writeText(url);
    setStatus({
      tone: "ok",
      text:
        url.length > 8000
          ? "Preview link copied. It's long because it carries your uploaded artwork, and some chat apps cut long links. Paste hosted image URLs for a short one."
          : "Preview link copied. Send it for sign-off: it opens the page exactly as it will look, with nothing published.",
      action: { label: "Open it", run: () => window.open(url, "_blank", "noopener") },
    });
  }

  const err = (k: FieldKey) => visible[k];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <nav className="flex h-[var(--nav-h)] items-center justify-between gap-3 px-4 md:px-8" aria-label="Studio">
          <div className="flex items-baseline gap-3">
            <Link href="/" className="font-display text-xl font-extrabold uppercase tracking-[0.14em]">
              Marquee
            </Link>
            <span className="text-sm font-semibold text-muted">Studio</span>
          </div>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="example">
              Start from an example
            </label>
            <select
              id="example"
              value=""
              onChange={(e) => loadExample(e.target.value)}
              className="h-10 max-w-44 rounded-[2px] border border-line bg-surface px-2.5 text-sm font-semibold text-ink hover:bg-raised"
            >
              <option value="" disabled>
                Load an example
              </option>
              {examples.map((e) => (
                <option key={e.slug} value={e.slug}>
                  {e.title}
                </option>
              ))}
            </select>
            <Button variant="ghost" onClick={startOver} className="hidden sm:inline-flex">
              <ArrowCounterClockwise size={16} aria-hidden /> Start over
            </Button>
          </div>
        </nav>
        <div className="px-4 pb-3 lg:hidden">
          <Segmented
            label="Studio view"
            value={tab}
            onChange={setTab}
            options={[
              { value: "edit", label: "Edit" },
              { value: "preview", label: "Preview" },
            ]}
          />
        </div>
      </header>

      <main className="grid flex-1 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]">
        {/* ---------- form ---------- */}
        <div ref={formRef} className={`flex min-w-0 flex-col lg:border-r lg:border-line ${tab === "edit" ? "" : "hidden lg:flex"}`}>
          <div className="flex-1 px-4 pt-8 md:px-8">
            <h1 className="type-display text-[clamp(3rem,6vw,4.5rem)]">New release</h1>
            <p className="mt-3 max-w-[48ch] text-muted">
              Fill in what you have. The preview updates as you type, and the page takes its colors from your artwork.
            </p>

            <Section title="The release">
              <Segmented
                label="Release type"
                value={draft.type}
                onChange={switchType}
                options={[
                  { value: "song", label: "Song", icon: <MusicNotes size={18} aria-hidden /> },
                  { value: "film", label: "Short film", icon: <FilmSlate size={18} aria-hidden /> },
                ]}
              />
              <TextField label="Title" value={draft.title} onChange={(v) => update("title", v)} error={err("title")} max={80} autoComplete="off" />
              <TextField
                label={film ? "Studio" : "Artist"}
                value={draft.artist}
                onChange={(v) => update("artist", v)}
                error={err("artist")}
                max={80}
                autoComplete="off"
              />
              <TextField
                label="Page address"
                value={draft.slug}
                onChange={(v) => update("slug", v.toLowerCase().replace(/\s+/g, "-"))}
                error={err("slug")}
                hint={`marquee/${draft.slug || "your-title"}`}
                spellCheck={false}
                autoComplete="off"
              />
              <div className="grid gap-6 sm:grid-cols-2">
                <TextField
                  label="Release date"
                  type="date"
                  value={draft.releaseDate}
                  onChange={(v) => update("releaseDate", v)}
                  error={err("releaseDate")}
                  hint="A future date shows a countdown."
                />
                <TextField
                  label={film ? "Runtime" : "Length"}
                  value={draft.duration}
                  onChange={(v) => update("duration", v)}
                  error={err("duration")}
                  placeholder={film ? "7:44" : "3:42"}
                  inputMode="numeric"
                />
              </div>
              <TextField label="Genre" value={draft.genre} onChange={(v) => update("genre", v)} error={err("genre")} placeholder={film ? "Animated short" : "Synthwave"} max={40} />
              <TextField
                label="Tagline"
                value={draft.tagline}
                onChange={(v) => update("tagline", v)}
                error={err("tagline")}
                max={140}
                hint="One line. It also becomes the description when the link is shared."
              />
              <TextArea
                label="About"
                value={draft.about}
                onChange={(v) => update("about", v)}
                error={err("about")}
                max={1200}
                rows={5}
                hint="The first paragraph shows large. Leave a blank line between paragraphs."
              />
            </Section>

            <Section title="Artwork" hint="Square for a song, 2:3 poster for a film. Uploads stay in this browser until you download.">
              <ImageInput
                label="Cover"
                hint={film ? "Poster, 2:3. Shows in the catalog and on share cards." : "Square, at least 1200 px."}
                value={draft.cover}
                onChange={(v) => update("cover", v)}
                error={err("cover")}
                shape={film ? "poster" : "square"}
              />
              {film ? (
                <ImageInput
                  label="Key art"
                  hint="A wide 16:9 frame. It's the poster on the trailer screen."
                  value={draft.keyArt}
                  onChange={(v) => update("keyArt", v)}
                  error={err("keyArt")}
                  shape="wide"
                />
              ) : null}
              <PaletteStrip palette={art.palette} readable={art.readable} source={art.src} />
            </Section>

            <Section title={film ? "Screen" : "Player"}>
              <MediaInput
                type={draft.type}
                value={draft.mediaUrl}
                fileName={audioFile?.name}
                onChange={(v) => update("mediaUrl", v)}
                onFile={takeAudio}
                error={err("mediaUrl")}
              />
              {film ? (
                <TextField
                  label="Button text"
                  value={draft.mediaLabel}
                  onChange={(v) => update("mediaLabel", v)}
                  placeholder="Play trailer"
                  hint="Say “Watch the film” when the link is the whole film."
                  max={32}
                />
              ) : null}
            </Section>

            <Section title={film ? "Where to watch" : "Where to listen"} hint="Marquee recognizes 17 platforms and picks the right logo and verb for each.">
              <LinkRows draft={draft} issues={visible} onChange={(links) => update("links", links)} />
            </Section>

            <Section title="Credits" hint="They become the billing block under the title and the end-credits roll.">
              <CreditRows rows={draft.credits} issues={visible} onChange={(credits) => update("credits", credits)} />
            </Section>

            {film ? (
              <Section title="Stills" hint="Up to eight frames for the strip under the story.">
                <StillRows rows={draft.stills} issues={visible} onChange={(stills) => update("stills", stills)} />
              </Section>
            ) : null}

            <Section title="Details" hint="All optional.">
              {film ? null : <TextField label="ISRC" value={draft.isrc} onChange={(v) => update("isrc", v)} placeholder="USUAN2300008" spellCheck={false} />}
              <TextField
                label="Pre-save link"
                value={draft.presaveUrl}
                onChange={(v) => update("presaveUrl", v)}
                error={err("presaveUrl")}
                inputMode="url"
                hint="Shown with the countdown before release day."
              />
              <TextField
                label="Made with"
                value={draft.tools}
                onChange={(v) => update("tools", v)}
                error={err("tools")}
                hint="Tools, separated by commas."
                placeholder="Blender, Runway, Suno"
              />
              <div className="grid gap-6 sm:grid-cols-2">
                <TextField label="License" value={draft.licenseName} onChange={(v) => update("licenseName", v)} error={err("licenseName")} placeholder="CC BY 4.0" />
                <TextField label="License link" value={draft.licenseUrl} onChange={(v) => update("licenseUrl", v)} error={err("licenseUrl")} inputMode="url" />
              </div>
              <TextField
                label="Attribution"
                value={draft.licenseAttribution}
                onChange={(v) => update("licenseAttribution", v)}
                error={err("licenseAttribution")}
                placeholder="© 2026 Your Studio"
              />
              <div className="grid gap-6 sm:grid-cols-2">
                <TextField label="Cover photo by" value={draft.coverCreditName} onChange={(v) => update("coverCreditName", v)} error={err("coverCreditName")} />
                <TextField
                  label="Photographer link"
                  value={draft.coverCreditUrl}
                  onChange={(v) => update("coverCreditUrl", v)}
                  error={err("coverCreditUrl")}
                  inputMode="url"
                />
              </div>
            </Section>
          </div>

          {/* ---------- export bar ---------- */}
          <div className="sticky bottom-0 z-20 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-md md:px-8">
            <div className="flex flex-col gap-3">
              <div className="flex min-h-5 items-start justify-between gap-3 text-sm" aria-live="polite">
                {status ? (
                  <p className={status.tone === "error" ? "font-medium text-danger" : status.tone === "ok" ? "text-ink" : "text-muted"}>
                    {status.tone === "ok" ? <Check size={14} className="mr-1.5 inline text-accent" aria-hidden /> : null}
                    {status.text}
                    {status.action ? (
                      <button type="button" onClick={status.action.run} className="ml-2 font-semibold text-accent underline underline-offset-2">
                        {status.action.label}
                      </button>
                    ) : null}
                  </p>
                ) : (
                  <p className="text-muted">
                    {issueCount ? `${issueCount} to go before export.` : "Ready to export."}{" "}
                    {saved === "full" ? "Too big to save in this browser: download to keep it." : saved ? "Draft saved in this browser." : ""}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={download}>
                  <DownloadSimple size={16} aria-hidden /> Download
                </Button>
                <Button onClick={shareLink}>
                  <LinkSimple size={16} aria-hidden /> Copy preview link
                </Button>
                <Button variant="ghost" onClick={copyJson}>
                  <Copy size={16} aria-hidden /> Copy JSON
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* ---------- preview ---------- */}
        <aside
          aria-label="Preview"
          className={`min-w-0 p-4 md:p-6 lg:sticky lg:top-[var(--nav-h)] lg:block lg:h-[calc(100dvh-var(--nav-h))] ${
            tab === "preview" ? "h-[calc(100dvh-var(--nav-h)-3.75rem)]" : "hidden"
          }`}
        >
          <PreviewPane release={preview} palette={art.palette} />
        </aside>
      </main>
    </div>
  );
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
