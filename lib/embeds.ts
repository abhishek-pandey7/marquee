/**
 * Turns whatever link the studio pastes into something the page can play.
 * Nothing third-party loads until the visitor asks for it (see TrailerPlayer).
 */

export type Embed =
  | { kind: "youtube"; id: string; src: string; watchUrl: string }
  | { kind: "vimeo"; id: string; src: string; watchUrl: string }
  | { kind: "spotify"; src: string; watchUrl: string }
  | { kind: "soundcloud"; src: string; watchUrl: string }
  | { kind: "audio"; src: string }
  | { kind: "unknown"; url: string };

const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)(\?.*)?$/i;

export function parseMedia(raw: string): Embed {
  const url = raw.trim();
  if (AUDIO_EXT.test(url) || url.startsWith("blob:") || url.startsWith("data:audio/")) {
    return { kind: "audio", src: url };
  }

  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { kind: "unknown", url };
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");

  if (host === "youtu.be" || host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1).split("/")[0]
        : u.searchParams.get("v") ?? u.pathname.match(/\/(?:embed|shorts|live|v)\/([\w-]{6,})/)?.[1] ?? "";
    if (/^[\w-]{6,}$/.test(id)) {
      const params = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1" });
      return {
        kind: "youtube",
        id,
        src: `https://www.youtube-nocookie.com/embed/${id}?${params}`,
        watchUrl: `https://www.youtube.com/watch?v=${id}`,
      };
    }
  }

  if (host.endsWith("vimeo.com")) {
    const id = u.pathname.match(/\/(\d{5,})/)?.[1];
    if (id) {
      return { kind: "vimeo", id, src: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`, watchUrl: url };
    }
  }

  if (host === "open.spotify.com") {
    const m = u.pathname.match(/\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
    if (m) return { kind: "spotify", src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, watchUrl: url };
  }

  if (host.endsWith("soundcloud.com")) {
    const params = new URLSearchParams({ url, color: "#ffffff", auto_play: "true", visual: "true" });
    return { kind: "soundcloud", src: `https://w.soundcloud.com/player/?${params}`, watchUrl: url };
  }

  return { kind: "unknown", url };
}
