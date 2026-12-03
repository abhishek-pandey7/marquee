// Precomputes waveform peaks for every release with a self-hosted audio file,
// so the page can draw the waveform without downloading the whole track first.
//
//   npm run peaks              (all releases)
//   npm run peaks -- my-song   (one release)
//
// Needs ffmpeg on PATH. Releases without peaks still work: the player decodes
// the file in the browser instead.

import { spawn } from "node:child_process";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const BARS = 160;
const RATE = 8000;
const dir = path.join(process.cwd(), "content", "releases");
const only = process.argv[2];

function decode(file: string): Promise<Int16Array> {
  return new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"]);
    const chunks: Buffer[] = [];
    ff.stdout.on("data", (c: Buffer) => chunks.push(c));
    ff.stderr.on("data", (c: Buffer) => process.stderr.write(c));
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code !== 0) return reject(new Error(`ffmpeg exited with ${code}`));
      const buf = Buffer.concat(chunks);
      resolve(new Int16Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 2)));
    });
  });
}

function peaks(samples: Int16Array): number[] {
  const size = Math.floor(samples.length / BARS);
  const out: number[] = [];
  for (let i = 0; i < BARS; i++) {
    let sum = 0;
    for (let j = i * size; j < (i + 1) * size; j++) sum += (samples[j] / 32768) ** 2;
    out.push(Math.sqrt(sum / size)); // RMS reads closer to loudness than the raw max
  }
  const max = Math.max(...out, 1e-6);
  return out.map((v) => Math.round((v / max) * 1000) / 1000);
}

for (const name of await readdir(dir)) {
  if (!name.endsWith(".json")) continue;
  if (only && name !== `${only}.json`) continue;
  const file = path.join(dir, name);
  const release = JSON.parse(await readFile(file, "utf8"));
  const url: string = release.media?.url ?? "";
  if (!url.startsWith("/") || !/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(url)) continue;
  const samples = await decode(path.join(process.cwd(), "public", url));
  release.media.peaks = peaks(samples);
  // keep the 160 numbers on one line so the file stays readable
  const json = JSON.stringify(release, null, 2).replace(
    /"peaks": \[[\s\S]*?\]/,
    () => `"peaks": ${JSON.stringify(release.media.peaks)}`,
  );
  await writeFile(file, json + "\n");
  console.log(`peaks: ${name} (${BARS} bars from ${(samples.length / RATE).toFixed(1)}s)`);
}
