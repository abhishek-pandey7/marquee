import {
  siApplemusic,
  siAudiomack,
  siBandcamp,
  siBlender,
  siDeezer,
  siImdb,
  siInstagram,
  siLetterboxd,
  siSoundcloud,
  siSpotify,
  siTidal,
  siTiktok,
  siVimeo,
  siWikipedia,
  siX,
  siYoutube,
  siYoutubemusic,
  type SimpleIcon,
} from "simple-icons";
import { Globe } from "@phosphor-icons/react/ssr";
import type { PlatformId } from "@/lib/platforms";

const MARKS: Partial<Record<PlatformId, SimpleIcon>> = {
  spotify: siSpotify,
  "apple-music": siApplemusic,
  "youtube-music": siYoutubemusic,
  youtube: siYoutube,
  soundcloud: siSoundcloud,
  bandcamp: siBandcamp,
  tidal: siTidal,
  deezer: siDeezer,
  audiomack: siAudiomack,
  vimeo: siVimeo,
  letterboxd: siLetterboxd,
  imdb: siImdb,
  wikipedia: siWikipedia,
  instagram: siInstagram,
  tiktok: siTiktok,
  x: siX,
  blender: siBlender,
};

/** Brand marks come from Simple Icons and render in the page's ink, not in brand colors. */
export function PlatformMark({ platform, size = 22 }: { platform: PlatformId; size?: number }) {
  const icon = MARKS[platform];
  if (!icon) return <Globe size={size} weight="regular" aria-hidden />;
  return (
    <svg role="img" aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
      <path d={icon.path} />
    </svg>
  );
}
