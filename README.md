# Marquee

Release pages for songs and short films. Each release is one JSON file, or one form in the built-in studio. Marquee turns it into a page that takes its colors from the cover art, plays the track or the trailer, bills the credits like a film poster, and unfurls with its own share card when the link gets posted.

**Live:** https://marquee-sepia.vercel.app · try [a film](https://marquee-sepia.vercel.app/spring), [a song](https://marquee-sepia.vercel.app/equatorial-complex) and [the studio](https://marquee-sepia.vercel.app/studio)

![The catalog: four releases, each tile wearing colors taken from its own artwork](docs/home.webp)

## What it does

**A page per release, colored from its artwork.** The server reads the cover's pixels and builds a palette in OKLCH. It picks the ground from the image's shadows and the accent from its most distinctive hue, then nudges lightness until every text and accent pairing passes WCAG AA, in a dark scheme and a light one. No two pages look alike, and none of them needed a designer.

| Short film | Single |
| --- | --- |
| ![Spring: the trailer screen with the title below it](docs/film.webp) | ![Equatorial Complex: cover, title and waveform player](docs/song.webp) |

**Films get a screen.** The key art sits on a 16:9 screen with a play button, and nothing from YouTube or Vimeo loads until someone presses it. Playing it brings the lights down: the rest of the page dims. Click outside the screen or press Esc to close it. Scroll away and the lights come back up while the film keeps playing.

**Songs get a real player.** It has a waveform you can click, drag or arrow-key through. A mini player follows the visitor down the page, and the phone's lock screen shows the cover and controls (Media Session). The blurred cover behind the page pulses with the low end of the track.

**Links that know where they go.** Paste a link and Marquee recognizes 17 platforms (Spotify, Apple Music, YouTube, Bandcamp, Letterboxd, IMDb and more), with the right logo and the right verb: Play, Watch, Log, Read. It replaces a paid smart-link service.

**Credits, the way films do them.** A billing block under the title, the full list in columns, and a **Roll credits** button that runs a proper end-credits crawl.

**Stills that you scroll through.** On film pages the stills strip pins while the page scrolls, runs through every frame, then lets the page move on.

**Release day takes care of itself.** Give a future date and the page shows a countdown with a pre-save link. On the day, it flips to "Out now" by itself, with no rebuild.

**Shares well.** Every release gets a generated 1200×630 card in its own colors, plus Open Graph and Twitter tags and JSON-LD (`Movie` or `MusicRecording`). Phones get the native share sheet; desktops copy the link.

### The studio

![The studio: the form on the left, a live preview of the page on the right](docs/studio.webp)

`/studio` is a builder for people who'd rather not touch JSON. You fill in the form and the preview on the right updates as you type. It's a real page in a frame, so you can flip it to phone size or the light scheme. Upload a cover and the page takes on its colors right away, with each pairing's contrast ratio shown.

When it's ready:

- **Download** gives you `<slug>.json` plus any files you uploaded, named and ready to commit.
- **Copy preview link** packs the whole release into a URL for sign-off from the director or artist. Nothing is stored or published.
- **Copy JSON** for pasting straight into the repo.

The studio validates with the same schema the build uses, so a release that exports cleanly will build. Drafts are saved in the browser.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The studio is at http://localhost:3000/studio.

```bash
npm run build   # type-check, lint, prerender every release
npm start       # serve the production build
```

## Add a release

**From the studio:** fill it in, press Download, then put `<slug>.json` in `content/releases/` and any downloaded images or audio in `public/releases/<slug>/`. Push, and the page builds on the next deploy.

**By hand:** add `content/releases/<slug>.json`. The smallest valid release:

```json
{
  "slug": "night-drive",
  "type": "song",
  "title": "Night Drive",
  "artist": "Your Name",
  "releaseDate": "2026-12-20",
  "cover": "/releases/night-drive/cover.jpg",
  "media": { "url": "/releases/night-drive/track.mp3" },
  "links": [{ "url": "https://open.spotify.com/track/..." }],
  "credits": [{ "role": "Written and produced by", "names": ["Your Name"] }]
}
```

A file that doesn't match the schema fails the build with a message that names the file and the field, written for whoever made the release, not for a developer.

For self-hosted audio, `npm run peaks -- <slug>` precomputes the waveform so it draws instantly (needs `ffmpeg`). Without it the browser works the waveform out on first play.

### Fields

| Field | Required | Notes |
| --- | --- | --- |
| `slug` | yes | Lowercase and dashes. Must match the file name. |
| `type` | yes | `song` or `film` |
| `title`, `artist` | yes | `artist` is the studio for a film |
| `releaseDate` | yes | `2026-12-08`, or a full ISO time for a timed premiere |
| `cover` | yes | Square for a song, 2:3 poster for a film. A `/path` in `public/` or a URL. |
| `media.url` | yes | YouTube, Vimeo, Spotify, SoundCloud, or an audio file |
| `media.label` | | Button text, e.g. "Watch the film" when it's the whole film |
| `keyArt` | | 16:9 frame for a film's screen. Also drives the palette. |
| `links[]` | | `{ url, label? }`. The platform is detected from the URL. |
| `credits[]` | | `{ role, names[] }`, in billing order |
| `duration`, `genre`, `tagline`, `about` | | `about` takes blank lines between paragraphs |
| `stills[]` | | `{ src, alt }`, up to 8 |
| `tools[]` | | "Made with", e.g. `["Blender", "Runway"]` |
| `isrc`, `presaveUrl` | | |
| `license`, `coverCredit` | | `{ name, url?, attribution }` and `{ name, url? }` |

The schema lives in [`lib/schema.ts`](lib/schema.ts) and is the single source of truth for the pages, the studio, preview links and the build.

## Deploy

Built for Vercel: import the repo with no settings or environment variables to set. Each push to the default branch redeploys, and each release page is prerendered at build time. The palette and share cards work out of the box because image processing runs on the server with `sharp`.

## How I built it

I built it in Claude Code, pairing with Claude on Opus. Two design skills set the bar. **design-taste-frontend** covered the anti-template rules: no eyebrows, no card soup, no AI purple, one accent, a real type scale. **impeccable** covered craft and audits. Its installer wanted to add global hooks, which I didn't allow, so I followed its written guidance by hand and ran its detector (`npx impeccable detect`) against every live page. It reports zero findings.

**Stack:** Next.js 16 (App Router, Cache Components, prerendered release pages), React 19, Tailwind CSS 4, zod, sharp, `next/og` for the share cards, Phosphor icons, Simple Icons for platform logos, lz-string for preview links. Type is Sofia Sans with its Extra Condensed cut for titles and billing.

Decisions worth knowing:

- **One schema everywhere.** The build, the studio and the preview links all validate against the same zod schema, so the preview can't drift from what ships.
- **One palette algorithm, two places.** The same pure function runs on `sharp` pixels on the server and on canvas pixels in the studio, so the colors you see while editing are the colors that publish.
- **Third parties load on demand.** Pages ship with no YouTube, Vimeo or Spotify scripts. They load when someone presses play.
- **Time is decided in the browser.** Countdown, "Out now" and "Released" are worked out on the visitor's clock, so a page built a week early still flips on the day.
- **No backend.** Pages are static, drafts live in the browser, and a preview link carries the whole release in its URL.

**Checked with:** `next build`, ESLint and TypeScript. Headless Chrome screenshots at 1440 px and 390 px in both color schemes. A scripted browser pass covering playback, keyboard seeking, the mini player, lights-down open and close, the credit roll and focus return, the pinned gallery, and reduced motion. The impeccable detector. Lighthouse on the production build: accessibility, best practices and SEO at 100 on every page. Performance is 99 to 100 on the catalog and every release page, though single runs on my laptop sometimes dip when the machine is busy. The studio, which renders in the browser, scores about 85.

## What I'd add next

- **Publish from the studio.** Sign in, press Publish, and it commits the release through the GitHub API, so nobody downloads files.
- **Click analytics per platform**, so the studio can see whether fans reach for Spotify or YouTube.
- **An assistant in the studio** that drafts the tagline and about text from rough notes, writes alt text for stills, and suggests the credit order.
- **EPs and albums:** several tracks on one page, with a track list driving the player.
- **Synced lyrics** under the waveform, and chapter markers for films.
- **Real pre-saves** through the Spotify and Apple Music APIs instead of a link out.

## Demo content and credits

The demo releases are real, open-licensed work, used with credit on each page:

- *Spring* (2019) and *Charge* (2022) by [Blender Studio](https://studio.blender.org), CC BY 4.0. Credits are taken from the studio's own pages.
- "Equatorial Complex" and "Neon Laser Horizon" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), CC BY 4.0.
- Song cover photographs by Anton Sulsky and Caleb George via Unsplash.
