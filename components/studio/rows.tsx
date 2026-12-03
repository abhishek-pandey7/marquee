"use client";

import { ArrowDown, ArrowUp, Plus, X } from "@phosphor-icons/react/ssr";
import { PlatformMark } from "@/components/release/PlatformMark";
import { rowId, type Draft, type Issues, type Row } from "@/lib/draft";
import { resolveLink } from "@/lib/platforms";
import { Button, inputClass } from "./fields";

type Move = (from: number, to: number) => void;

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function RowTools({ index, count, onMove, onRemove, what }: { index: number; count: number; onMove: Move; onRemove: () => void; what: string }) {
  const n = index + 1;
  return (
    <div className="flex shrink-0 items-center">
      <button
        type="button"
        className="grid size-9 place-items-center rounded-[2px] text-muted hover:bg-raised hover:text-ink disabled:opacity-30"
        onClick={() => onMove(index, index - 1)}
        disabled={index === 0}
        aria-label={`Move ${what} ${n} up`}
      >
        <ArrowUp size={16} />
      </button>
      <button
        type="button"
        className="grid size-9 place-items-center rounded-[2px] text-muted hover:bg-raised hover:text-ink disabled:opacity-30"
        onClick={() => onMove(index, index + 1)}
        disabled={index === count - 1}
        aria-label={`Move ${what} ${n} down`}
      >
        <ArrowDown size={16} />
      </button>
      <button
        type="button"
        className="grid size-9 place-items-center rounded-[2px] text-muted hover:bg-raised hover:text-danger"
        onClick={onRemove}
        aria-label={`Remove ${what} ${n}`}
      >
        <X size={16} />
      </button>
    </div>
  );
}

const URL_RUN = /https?:\/\/[^\s,]+/g;

export function LinkRows({
  draft,
  issues,
  onChange,
}: {
  draft: Draft;
  issues: Issues;
  onChange: (links: Draft["links"]) => void;
}) {
  const rows = draft.links;
  const set = (id: string, patch: Partial<Row<{ url: string; label: string }>>) =>
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  // Pasting a block of links (from a distributor email, a doc) fills one row per link.
  const onPaste = (index: number) => (e: React.ClipboardEvent<HTMLInputElement>) => {
    const urls = e.clipboardData.getData("text").match(URL_RUN);
    if (!urls || urls.length < 2) return;
    e.preventDefault();
    const fresh = urls.map((url) => ({ id: rowId(), url, label: "" }));
    const next = rows.slice();
    next.splice(index, rows[index].url.trim() ? 0 : 1, ...fresh);
    onChange(next.slice(0, 12));
  };

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {rows.map((row, i) => {
          const resolved = row.url.trim() ? resolveLink({ url: row.url.trim() }, draft.type) : null;
          const known = resolved && resolved.platform !== "web";
          const error = issues[`links.${row.id}`];
          return (
            <li key={row.id} className="flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <div className="relative min-w-0 flex-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden>
                    <PlatformMark platform={resolved?.platform ?? "web"} size={18} />
                  </span>
                  <input
                    value={row.url}
                    onChange={(e) => set(row.id, { url: e.target.value })}
                    onPaste={onPaste(i)}
                    inputMode="url"
                    placeholder="https://open.spotify.com/track/..."
                    aria-label={`Link ${i + 1}`}
                    aria-invalid={!!error}
                    className={`${inputClass} h-11 pl-10 ${known ? "pr-28" : ""}`}
                  />
                  {known ? (
                    <span className="pointer-events-none absolute right-3 top-1/2 max-w-24 -translate-y-1/2 truncate text-sm font-semibold text-accent">
                      {resolved.name}
                    </span>
                  ) : null}
                </div>
                <RowTools index={i} count={rows.length} what="link" onMove={(a, b) => onChange(move(rows, a, b))} onRemove={() => onChange(rows.filter((r) => r.id !== row.id))} />
              </div>
              {resolved && !known ? (
                <input
                  value={row.label}
                  onChange={(e) => set(row.id, { label: e.target.value })}
                  placeholder={`Button name, e.g. ${resolved.name}`}
                  aria-label={`Name for link ${i + 1}`}
                  className={`${inputClass} h-10 text-sm sm:mr-[7.25rem]`}
                />
              ) : null}
              {error ? <p className="text-sm font-medium text-danger">{error}</p> : null}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => onChange([...rows, { id: rowId(), url: "", label: "" }])} disabled={rows.length >= 12}>
          <Plus size={16} aria-hidden /> Add link
        </Button>
        <p className="text-sm text-muted">Tip: paste a whole list of links into one box.</p>
      </div>
    </div>
  );
}

const ROLES = [
  "Directed by",
  "Written by",
  "Produced by",
  "Executive producer",
  "Written and produced by",
  "Performed by",
  "Vocals",
  "Music by",
  "Mixed by",
  "Mastered by",
  "Cinematography",
  "Edited by",
  "Sound",
  "Animation",
  "Art direction",
  "Prompting and generation",
  "Cover art",
];

export function CreditRows({
  rows,
  issues,
  onChange,
}: {
  rows: Draft["credits"];
  issues: Issues;
  onChange: (credits: Draft["credits"]) => void;
}) {
  const set = (id: string, patch: Partial<Row<{ role: string; names: string }>>) =>
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div className="flex flex-col gap-3">
      <datalist id="credit-roles">
        {ROLES.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
      <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7.25rem] gap-2 text-sm font-semibold sm:grid" aria-hidden>
        <span>Role</span>
        <span>Names, separated by commas</span>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((row, i) => {
          const roleError = issues[`credits.${row.id}.role`];
          const namesError = issues[`credits.${row.id}.names`];
          return (
            <li key={row.id} className="flex flex-col gap-1.5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <input
                  value={row.role}
                  list="credit-roles"
                  onChange={(e) => set(row.id, { role: e.target.value })}
                  placeholder="Role"
                  aria-label={`Credit ${i + 1} role`}
                  aria-invalid={!!roleError}
                  className={`${inputClass} h-11`}
                />
                <div className="sm:order-last">
                  <RowTools index={i} count={rows.length} what="credit" onMove={(a, b) => onChange(move(rows, a, b))} onRemove={() => onChange(rows.filter((r) => r.id !== row.id))} />
                </div>
                <input
                  value={row.names}
                  onChange={(e) => set(row.id, { names: e.target.value })}
                  placeholder="Names"
                  aria-label={`Credit ${i + 1} names, separated by commas`}
                  aria-invalid={!!namesError}
                  className={`${inputClass} col-span-2 h-11 sm:col-span-1`}
                />
              </div>
              {roleError || namesError ? <p className="text-sm font-medium text-danger">{roleError ?? namesError}</p> : null}
            </li>
          );
        })}
      </ul>
      <div>
        <Button onClick={() => onChange([...rows, { id: rowId(), role: "", names: "" }])} disabled={rows.length >= 40}>
          <Plus size={16} aria-hidden /> Add credit
        </Button>
      </div>
    </div>
  );
}

export function StillRows({
  rows,
  issues,
  onChange,
}: {
  rows: Draft["stills"];
  issues: Issues;
  onChange: (stills: Draft["stills"]) => void;
}) {
  const set = (id: string, patch: Partial<Row<{ src: string; alt: string }>>) =>
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {rows.map((row, i) => {
          const error = issues[`stills.${row.id}.src`] ?? issues[`stills.${row.id}.alt`];
          return (
            <li key={row.id} className="flex flex-col gap-1.5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <input
                  value={row.src}
                  onChange={(e) => set(row.id, { src: e.target.value })}
                  placeholder="https://... or /releases/your-film/still-1.webp"
                  aria-label={`Still ${i + 1} image`}
                  className={`${inputClass} h-11`}
                />
                <RowTools index={i} count={rows.length} what="still" onMove={(a, b) => onChange(move(rows, a, b))} onRemove={() => onChange(rows.filter((r) => r.id !== row.id))} />
                <input
                  value={row.alt}
                  onChange={(e) => set(row.id, { alt: e.target.value })}
                  placeholder="What's in the frame, for screen readers"
                  aria-label={`Still ${i + 1} description`}
                  className={`${inputClass} col-span-2 h-10 text-sm`}
                />
              </div>
              {error ? <p className="text-sm font-medium text-danger">{error}</p> : null}
            </li>
          );
        })}
      </ul>
      <div>
        <Button onClick={() => onChange([...rows, { id: rowId(), src: "", alt: "" }])} disabled={rows.length >= 8}>
          <Plus size={16} aria-hidden /> Add still
        </Button>
      </div>
    </div>
  );
}
