# Marquee design system

The contract every release page, the catalog and the studio follow. The direction for the release page itself is in [`.impeccable/surface-briefs/release-page.md`](.impeccable/surface-briefs/release-page.md).

## Thesis

A release page is the release's premiere, not a link list. The artwork sets the house lights, the work plays in the first viewport, and the credits are typeset like a film poster. Every page comes from one data file, so the design has to hold for any cover, any title length and any credit list, with no designer in the loop.

## Color

Each page derives its own scheme from its artwork (`lib/palette.ts`). The same pure function runs on the server through `sharp` and in the studio through a canvas.

| Token | Role | How it's made |
| --- | --- | --- |
| `surface` | page ground | the hue of the image's shadows, at screening-room depth (dark L 0.20, light L 0.965) |
| `raised` | hover rows, controls | `surface` lifted one step |
| `line` | hairline rules | `surface` lifted two steps |
| `ink` | text | the ground hue near white or near black, at least 12:1 on `surface` |
| `muted` | secondary text | at least 4.6:1 on `raised` |
| `accent` | the one accent: play, verbs, the title in the billing block | the image's most distinctive hue, favoring distance from the ground, walked in lightness to at least 4.6:1 on `raised` |
| `on-accent` | text on accent | `surface` when it reaches 4.6:1 on the accent; otherwise pushed darker (dark scheme) or to near white (light) |
| `danger` | studio form errors only | fixed, not derived |

Rules: one accent per page, used for the primary action and nothing decorative. Gray images get a near-neutral ground (chroma 0.008) instead of a forced tint. Dark is the default; light follows `prefers-color-scheme`. The catalog and the studio wear a fixed house palette, and each catalog tile wears its own release's palette.

## Type

- **Sofia Sans Extra Condensed**, weight 850, uppercase, line-height 0.86: titles, section heads, the billing block, the credit columns. Display tops out at 6rem.
- **Sofia Sans**: everything you read. Body is 1.0625rem at 1.6, with `text-wrap: pretty` on paragraphs and `balance` on display type.
- Tabular figures for every time, date and counter.
- No eyebrows or kickers. A section is named by its head, once.

## Shape and space

- Media edges are square; controls take a 2px radius. No pills, and no cards except the catalog tiles, where a tile is the palette swatch.
- Group with hairline rules and space, not boxes.
- Content width is 1400px with 1rem / 2rem gutters. Sections breathe at 5 to 7rem vertically.

## Motion

- Entrances: content rises 14px and fades in, staggered by `--i`, with `cubic-bezier(0.16, 1, 0.3, 1)`.
- The ambient backdrop drifts over 38s and scales and brightens with the track's low end (`--level`, from a Web Audio analyser).
- The stills strip is driven by scroll position, never by time.
- Under `prefers-reduced-motion`: no drift, no entrance animation, no crawl (the credit roll becomes a still, scrollable list), and the stills become a plain swipeable strip.

## Signature interactions

| Interaction | Behavior |
| --- | --- |
| Lights down | Playing a film dims everything except the screen to 12%. A click outside the screen, Esc, or Close ends it; scrolling away only brings the lights up. |
| Roll credits | A full-screen `<dialog>` crawl sized to the credit list. Pause button or press and hold to stop it; focus returns to the trigger. |
| Breathing backdrop | The blurred artwork behind a song scales and brightens with the bass. |
| Pinned stills | The strip pins and runs through every frame before the page moves on, and in reverse on the way up. |
| Mini player | Slides up when the main player leaves view while a track plays, in the page's own palette. |

## Browser surfaces

Selection, caret, scrollbar and focus rings all take the page palette. Focus is a 2px accent outline with a 3px offset, visible only on keyboard focus.

## Deviation from the brief

The brief put the film title over the lower-left of the screen. It sits below the screen instead: the whole screen is the play button, a heading can't live inside a button, and type laid over arbitrary key art can't promise contrast for every film.

## Asset provenance

Every raster that ships, and where it came from:

| Asset | Source | License |
| --- | --- | --- |
| `public/releases/spring/*` | Frames from *Spring*, Blender Studio gallery | CC BY 4.0, Blender Foundation |
| `public/releases/charge/*` | Frames from *Charge*, Blender Studio gallery | CC BY 4.0, Blender Foundation |
| `public/releases/equatorial-complex/cover.webp` | Photograph by Anton Sulsky, Unsplash | Unsplash License |
| `public/releases/neon-laser-horizon/cover.webp` | Photograph by Caleb George, Unsplash | Unsplash License |
| `public/releases/*/track.mp3` | Kevin MacLeod, incompetech.com | CC BY 4.0 |
| Share cards (`opengraph-image`) | Generated per request from the assets above | as above |
| `docs/*.webp` | Screenshots of this app | this repo |
| `assets/fonts/*.ttf` | Sofia Sans, Google Fonts | SIL Open Font License |
| Platform logos | Simple Icons | CC0 |
