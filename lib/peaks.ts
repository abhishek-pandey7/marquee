/** Waveform bars for the audio player: RMS per slice, normalized to the loudest slice. */
export const PEAK_BARS = 160;

export function computePeaks(data: Float32Array, bars = PEAK_BARS): number[] {
  const size = Math.max(1, Math.floor(data.length / bars));
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    let sum = 0;
    for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j++) sum += data[j] * data[j];
    out.push(Math.sqrt(sum / size));
  }
  const max = Math.max(...out, 1e-6);
  return out.map((v) => Math.round((v / max) * 1000) / 1000);
}

/** Decodes an audio file in the browser and returns its waveform bars. */
export async function peaksFromAudio(buffer: ArrayBuffer, bars = PEAK_BARS): Promise<number[]> {
  const ctx = new OfflineAudioContext(1, 1, 44100);
  const audio = await ctx.decodeAudioData(buffer);
  return computePeaks(audio.getChannelData(0), bars);
}
