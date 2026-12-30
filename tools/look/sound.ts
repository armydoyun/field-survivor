/** 효과음을 오프라인으로 만들어 크기를 잰다. 올가미가 가장 커야 한다. */
import { SOUNDS } from '../../src/audio/sounds.ts';
import type { SoundName } from '../../src/audio/sounds.ts';

const RATE = 44100;
/** 귀가 크기를 느끼는 정도의 짧은 창(초) */
const WINDOW = 0.1;

function loudest(data: Float32Array): number {
  const size = Math.floor(RATE * WINDOW);
  let best = 0;
  for (let start = 0; start + size <= data.length; start += Math.floor(size / 4)) {
    let sum = 0;
    for (let index = start; index < start + size; index += 1) sum += data[index] ** 2;
    best = Math.max(best, Math.sqrt(sum / size));
  }
  return best;
}

export async function measureSounds() {
  const rows: { name: string; peak: number; rms: number }[] = [];
  for (const name of Object.keys(SOUNDS) as SoundName[]) {
    const ctx = new OfflineAudioContext(1, RATE * 2, RATE);
    SOUNDS[name].play({ ctx, out: ctx.destination, track: () => {} }, 0.05, 8);
    const data = (await ctx.startRendering()).getChannelData(0);
    let peak = 0;
    for (const value of data) peak = Math.max(peak, Math.abs(value));
    rows.push({ name, peak: Math.round(peak * 100) / 100, rms: Math.round(loudest(data) * 1000) });
  }
  return rows.sort((a, b) => b.rms - a.rms);
}
