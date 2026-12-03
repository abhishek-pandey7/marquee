import { z } from "zod";
import { PLATFORM_IDS } from "./platforms";

/**
 * The single source of truth for a release. Pages, the studio builder,
 * preview links and the JSON files in content/releases all go through it.
 */

const assetRef = z
  .string()
  .trim()
  .min(1, "Add an image path or URL")
  .refine((v) => v.startsWith("/") || /^https?:\/\//.test(v) || v.startsWith("data:image/") || v.startsWith("blob:"), {
    message: "Use a /path in public/ or a full https:// URL",
  });

export const linkSchema = z.object({
  url: z.string().trim().url("Paste a full link, starting with https://"),
  platform: z.enum(PLATFORM_IDS).optional(),
  label: z.string().trim().max(40).optional(),
});

export const creditSchema = z.object({
  role: z.string().trim().min(1, "Name the role"),
  names: z.array(z.string().trim().min(1)).min(1, "Add at least one name"),
});

export const stillSchema = z.object({
  src: assetRef,
  alt: z.string().trim().min(1, "Describe the still for screen readers"),
});

export const mediaSchema = z.object({
  /** YouTube, Vimeo, Spotify or SoundCloud link, or an audio file (.mp3, .m4a, .ogg, .wav). */
  url: z.string().trim().min(1, "Add a trailer, video or audio link"),
  /** Button text, e.g. "Watch the film" when the video is the whole film rather than a trailer. */
  label: z.string().trim().max(32).optional(),
  /** Precomputed waveform peaks (0..1) for self-hosted audio. Optional: computed in the browser when missing. */
  peaks: z.array(z.number().min(0).max(1)).optional(),
});

export const releaseSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only"),
  type: z.enum(["song", "film"]),
  title: z.string().trim().min(1, "Every release needs a title").max(80),
  artist: z.string().trim().min(1, "Who made it?").max(80),
  /** YYYY-MM-DD, or a full ISO date-time for a timed premiere. */
  releaseDate: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), "Use a date like 2026-12-08"),
  /** m:ss or h:mm:ss */
  duration: z
    .string()
    .trim()
    .regex(/^(\d+:)?\d{1,2}:\d{2}$/, "Use m:ss, like 3:42")
    .optional(),
  genre: z.string().trim().max(40).optional(),
  tagline: z.string().trim().max(140).optional(),
  about: z.string().trim().max(1200).optional(),
  cover: assetRef,
  /** 16:9 frame for films: the trailer poster and the hero screen. */
  keyArt: assetRef.optional(),
  media: mediaSchema,
  links: z.array(linkSchema).max(12),
  credits: z.array(creditSchema).max(40),
  stills: z.array(stillSchema).max(8).optional(),
  tools: z.array(z.string().trim().min(1)).max(10).optional(),
  isrc: z.string().trim().optional(),
  presaveUrl: z.string().trim().url().optional(),
  coverCredit: z
    .object({ name: z.string().trim().min(1), url: z.string().trim().url().optional() })
    .optional(),
  license: z
    .object({
      name: z.string().trim().min(1),
      url: z.string().trim().url().optional(),
      attribution: z.string().trim().min(1),
    })
    .optional(),
});

export type Release = z.infer<typeof releaseSchema>;
export type ReleaseLink = z.infer<typeof linkSchema>;
export type Credit = z.infer<typeof creditSchema>;
