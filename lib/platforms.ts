/**
 * Every place a release can live. Detection runs on the URL alone, so the
 * studio pastes links and never picks platforms from a dropdown.
 */

export const PLATFORM_IDS = [
  "spotify",
  "apple-music",
  "youtube-music",
  "youtube",
  "soundcloud",
  "bandcamp",
  "tidal",
  "deezer",
  "audiomack",
  "vimeo",
  "letterboxd",
  "imdb",
  "wikipedia",
  "instagram",
  "tiktok",
  "x",
  "blender",
  "web",
] as const;

export type PlatformId = (typeof PLATFORM_IDS)[number];

type PlatformInfo = {
  name: string;
  /** The verb on the button: what the visitor does there. */
  verb: { song: string; film: string };
  hosts: RegExp;
};

export const PLATFORMS: Record<PlatformId, PlatformInfo> = {
  spotify: { name: "Spotify", verb: { song: "Play", film: "Listen" }, hosts: /(^|\.)spotify\.com$|^spotify\.link$/ },
  "apple-music": { name: "Apple Music", verb: { song: "Play", film: "Listen" }, hosts: /^music\.apple\.com$/ },
  "youtube-music": { name: "YouTube Music", verb: { song: "Play", film: "Play" }, hosts: /^music\.youtube\.com$/ },
  youtube: { name: "YouTube", verb: { song: "Watch", film: "Watch" }, hosts: /(^|\.)youtube\.com$|^youtu\.be$|^youtube-nocookie\.com$/ },
  soundcloud: { name: "SoundCloud", verb: { song: "Play", film: "Listen" }, hosts: /(^|\.)soundcloud\.com$|^on\.soundcloud\.com$/ },
  bandcamp: { name: "Bandcamp", verb: { song: "Buy", film: "Buy" }, hosts: /(^|\.)bandcamp\.com$/ },
  tidal: { name: "TIDAL", verb: { song: "Play", film: "Play" }, hosts: /(^|\.)tidal\.com$/ },
  deezer: { name: "Deezer", verb: { song: "Play", film: "Play" }, hosts: /(^|\.)deezer\.com$|^deezer\.page\.link$/ },
  audiomack: { name: "Audiomack", verb: { song: "Play", film: "Play" }, hosts: /(^|\.)audiomack\.com$/ },
  vimeo: { name: "Vimeo", verb: { song: "Watch", film: "Watch" }, hosts: /(^|\.)vimeo\.com$/ },
  letterboxd: { name: "Letterboxd", verb: { song: "Log", film: "Log" }, hosts: /(^|\.)letterboxd\.com$|^boxd\.it$/ },
  imdb: { name: "IMDb", verb: { song: "View", film: "View" }, hosts: /(^|\.)imdb\.com$/ },
  wikipedia: { name: "Wikipedia", verb: { song: "Read", film: "Read" }, hosts: /(^|\.)wikipedia\.org$/ },
  instagram: { name: "Instagram", verb: { song: "Follow", film: "Follow" }, hosts: /(^|\.)instagram\.com$/ },
  tiktok: { name: "TikTok", verb: { song: "Follow", film: "Follow" }, hosts: /(^|\.)tiktok\.com$/ },
  x: { name: "X", verb: { song: "Follow", film: "Follow" }, hosts: /^(www\.)?(x|twitter)\.com$/ },
  blender: { name: "Blender Studio", verb: { song: "Visit", film: "Visit" }, hosts: /(^|\.)blender\.org$/ },
  web: { name: "Website", verb: { song: "Visit", film: "Visit" }, hosts: /$^/ },
};

export function detectPlatform(url: string): PlatformId {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "web";
  }
  for (const id of PLATFORM_IDS) {
    if (id === "web") continue;
    if (PLATFORMS[id].hosts.test(host)) return id;
  }
  return "web";
}

/** Readable host for generic links: "incompetech.com". */
export function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function resolveLink(link: { url: string; platform?: PlatformId; label?: string }, type: "song" | "film") {
  const platform = link.platform ?? detectPlatform(link.url);
  const info = PLATFORMS[platform];
  const name = link.label ?? (platform === "web" ? hostLabel(link.url) : info.name);
  return { platform, name, verb: info.verb[type], url: link.url };
}
