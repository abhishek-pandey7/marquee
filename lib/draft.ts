import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import { releaseSchema, type Release } from "./schema";

/**
 * The studio edits a flat, string-friendly draft. It becomes a Release only
 * through the same zod schema the build uses, so what previews here builds there.
 */

export type Row<T> = T & { id: string };

export type Draft = {
  v: 1;
  type: "song" | "film";
  title: string;
  artist: string;
  slug: string;
  slugEdited: boolean;
  releaseDate: string;
  duration: string;
  genre: string;
  tagline: string;
  about: string;
  cover: string;
  keyArt: string;
  mediaUrl: string;
  mediaLabel: string;
  peaks?: number[];
  links: Row<{ url: string; label: string }>[];
  credits: Row<{ role: string; names: string }>[];
  stills: Row<{ src: string; alt: string }>[];
  tools: string;
  isrc: string;
  presaveUrl: string;
  licenseName: string;
  licenseUrl: string;
  licenseAttribution: string;
  coverCreditName: string;
  coverCreditUrl: string;
};

export type FieldKey = Exclude<keyof Draft, "v" | "slugEdited" | "peaks" | "links" | "credits" | "stills">;

let seq = 0;
export const rowId = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`;

export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function emptyDraft(today: string): Draft {
  return {
    v: 1,
    type: "song",
    title: "",
    artist: "",
    slug: "",
    slugEdited: false,
    releaseDate: today,
    duration: "",
    genre: "",
    tagline: "",
    about: "",
    cover: "",
    keyArt: "",
    mediaUrl: "",
    mediaLabel: "",
    links: [{ id: rowId(), url: "", label: "" }],
    credits: [{ id: rowId(), role: "Written and produced by", names: "" }],
    stills: [],
    tools: "",
    isrc: "",
    presaveUrl: "",
    licenseName: "",
    licenseUrl: "",
    licenseAttribution: "",
    coverCreditName: "",
    coverCreditUrl: "",
  };
}

export function draftFromRelease(r: Release): Draft {
  return {
    v: 1,
    type: r.type,
    title: r.title,
    artist: r.artist,
    slug: r.slug,
    slugEdited: true,
    releaseDate: r.releaseDate,
    duration: r.duration ?? "",
    genre: r.genre ?? "",
    tagline: r.tagline ?? "",
    about: r.about ?? "",
    cover: r.cover,
    keyArt: r.keyArt ?? "",
    mediaUrl: r.media.url,
    mediaLabel: r.media.label ?? "",
    peaks: r.media.peaks,
    links: r.links.map((l) => ({ id: rowId(), url: l.url, label: l.label ?? "" })),
    credits: r.credits.map((c) => ({ id: rowId(), role: c.role, names: c.names.join(", ") })),
    stills: (r.stills ?? []).map((s) => ({ id: rowId(), ...s })),
    tools: r.tools?.join(", ") ?? "",
    isrc: r.isrc ?? "",
    presaveUrl: r.presaveUrl ?? "",
    licenseName: r.license?.name ?? "",
    licenseUrl: r.license?.url ?? "",
    licenseAttribution: r.license?.attribution ?? "",
    coverCreditName: r.coverCredit?.name ?? "",
    coverCreditUrl: r.coverCredit?.url ?? "",
  };
}

const opt = (v: string) => (v.trim() ? v.trim() : undefined);
const list = (v: string) =>
  v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** The draft as a plain object, ready for releaseSchema. Empty optional fields are left out. */
export function candidateFromDraft(d: Draft) {
  const film = d.type === "film";
  const tools = list(d.tools);
  const anyLicense = d.licenseName.trim() || d.licenseUrl.trim() || d.licenseAttribution.trim();
  return {
    slug: d.slug.trim(),
    type: d.type,
    title: d.title.trim(),
    artist: d.artist.trim(),
    releaseDate: d.releaseDate.trim(),
    duration: opt(d.duration),
    genre: opt(d.genre),
    tagline: opt(d.tagline),
    about: opt(d.about),
    cover: d.cover.trim(),
    keyArt: film ? opt(d.keyArt) : undefined,
    media: {
      url: d.mediaUrl.trim(),
      label: film ? opt(d.mediaLabel) : undefined,
      peaks: film ? undefined : d.peaks,
    },
    links: d.links.filter((l) => l.url.trim()).map((l) => ({ url: l.url.trim(), label: opt(l.label) })),
    credits: d.credits
      .filter((c) => c.role.trim() || c.names.trim())
      .map((c) => ({ role: c.role.trim(), names: list(c.names) })),
    stills: film && d.stills.some((s) => s.src.trim()) ? d.stills.filter((s) => s.src.trim()).map(({ src, alt }) => ({ src: src.trim(), alt: alt.trim() })) : undefined,
    tools: tools.length ? tools : undefined,
    isrc: film ? undefined : opt(d.isrc),
    presaveUrl: opt(d.presaveUrl),
    coverCredit: opt(d.coverCreditName) ? { name: d.coverCreditName.trim(), url: opt(d.coverCreditUrl) } : undefined,
    license: anyLicense
      ? { name: d.licenseName.trim(), url: opt(d.licenseUrl), attribution: d.licenseAttribution.trim() }
      : undefined,
  };
}

export type Issues = Record<string, string>;

/**
 * Validates a draft and keys each problem by where it shows in the form:
 * a field name, or "links.<rowId>", "credits.<rowId>.role" and so on.
 */
export function validateDraft(d: Draft): { release?: Release; issues: Issues } {
  const parsed = releaseSchema.safeParse(candidateFromDraft(d));
  if (parsed.success) return { release: parsed.data, issues: {} };

  const issues: Issues = {};
  const links = d.links.filter((l) => l.url.trim());
  const credits = d.credits.filter((c) => c.role.trim() || c.names.trim());
  const stills = d.stills.filter((s) => s.src.trim());
  for (const issue of parsed.error.issues) {
    const [head, a, b] = issue.path as (string | number)[];
    let key: string;
    if (head === "media") key = "mediaUrl";
    else if (head === "links" && typeof a === "number") key = `links.${links[a]?.id}`;
    else if (head === "credits" && typeof a === "number") key = `credits.${credits[a]?.id}.${b === "names" ? "names" : "role"}`;
    else if (head === "stills" && typeof a === "number") key = `stills.${stills[a]?.id}.${String(b)}`;
    else if (head === "license") key = a === "url" ? "licenseUrl" : a === "attribution" ? "licenseAttribution" : "licenseName";
    else if (head === "coverCredit") key = a === "url" ? "coverCreditUrl" : "coverCreditName";
    else key = String(head);
    issues[key] ??= issue.message;
  }
  return { issues };
}

const PLACEHOLDER_COVER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#232733"/><rect x="0.5" y="0.5" width="599" height="599" fill="none" stroke="#3a4050"/></svg>`,
  );

/**
 * A forgiving Release for the live preview: whatever is filled in shows,
 * and anything required but missing gets a stand-in.
 */
export function previewFromDraft(d: Draft): Release {
  const c = candidateFromDraft(d);
  const film = d.type === "film";
  return {
    ...c,
    slug: c.slug || "untitled",
    title: c.title || "Untitled",
    artist: c.artist || (film ? "Your studio" : "Your name"),
    releaseDate: Number.isNaN(Date.parse(c.releaseDate)) ? "2026-12-08" : c.releaseDate,
    duration: c.duration && /^(\d+:)?\d{1,2}:\d{2}$/.test(c.duration) ? c.duration : undefined,
    cover: c.cover || PLACEHOLDER_COVER,
    keyArt: c.keyArt,
    media: { ...c.media, url: c.media.url || "" },
    links: c.links.filter((l) => /^https?:\/\/\S+\.\S+/.test(l.url)),
    credits: c.credits.filter((cr) => cr.role && cr.names.length),
    stills: c.stills?.filter((s) => s.alt),
    presaveUrl: c.presaveUrl && /^https?:\/\//.test(c.presaveUrl) ? c.presaveUrl : undefined,
    license: c.license?.name && c.license.attribution ? c.license : undefined,
  } as Release;
}

/* Share links: the whole release, compressed into the URL. Nothing is stored anywhere. */

export function encodeShare(release: Release) {
  return compressToEncodedURIComponent(JSON.stringify(release));
}

export function decodeShare(encoded: string): { release?: Release; error?: string } {
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return { error: "This preview link is incomplete. Ask for the link again, and copy all of it." };
    const parsed = releaseSchema.safeParse(JSON.parse(json));
    if (!parsed.success) return { error: "This preview link was made with a different version of Marquee and can't be read." };
    return { release: parsed.data };
  } catch {
    return { error: "This preview link is damaged. Ask for the link again, and copy all of it." };
  }
}
