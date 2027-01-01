/** 판의 순간: 피격 · 줍기 · 레벨업 · 도장 · 보스 · 끝. */
import { CHIME, notes } from './sound-shape.ts';
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';

export const MOMENT_SOUNDS = {
  hurt: {
    length: 0.25,
    rule: { max: 1, gap: 0.15, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.24, gain: 0.45, wave: 'sine', freq: 170, to: 55 });
      tone(kit, { at, length: 0.12, gain: 0.14, wave: 'sawtooth', freq: 110, to: 80 });
      noise(kit, { at, length: 0.14, gain: 0.22, filter: 'lowpass', freq: 600 });
    },
  },
  gem: {
    length: 0.07,
    rule: { max: 2, gap: 0.045 },
    play(kit, at, streak) {
      const freq = 880 * 2 ** (Math.min(12, streak) / 12);
      tone(kit, { at, length: 0.065, gain: 0.07, wave: 'sine', freq });
    },
  },
  star: {
    length: 0.3,
    rule: { max: 2, gap: 0.08 },
    play: (kit, at) => notes(kit, at, [1046.5, 1567.98], 0.07, { gain: 0.18, length: 0.22 }),
  },
  chest: {
    length: 0.6,
    rule: { max: 1, gap: 0.3, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.2, gain: 0.4, wave: 'sine', freq: 140, to: 60 });
      notes(kit, at + 0.12, [587.33, 739.99, 880, 1174.66], 0.08, { gain: 0.2, length: 0.25 });
    },
  },
  levelup: {
    length: 0.45,
    rule: { max: 1, gap: 0.2, vital: true },
    play: (kit, at) => notes(kit, at, [392, 523.25, 659.25], 0.09, { gain: 0.2, length: 0.26 }),
  },
  stamp: {
    length: 0.5,
    rule: { max: 1, gap: 0.3, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.14, gain: 0.34, wave: 'sine', freq: 170, to: 70 });
      noise(kit, { at, length: 0.05, gain: 0.3, filter: 'lowpass', freq: 1200 });
      notes(kit, at + 0.14, [783.99, 1174.66], 0.09, { gain: 0.2, length: 0.28 });
    },
  },
  /** 연필이 사각거린다. */
  sketch: {
    length: 0.7,
    rule: { max: 1, gap: 0.4, vital: true },
    play(kit, at) {
      for (const [delay, freq] of [
        [0, 2600],
        [0.11, 3600],
        [0.24, 2900],
        [0.36, 3900],
        [0.5, 3100],
      ]) {
        const spec = { at: at + delay, length: 0.1, gain: 0.13, attack: 0.03 };
        noise(kit, { ...spec, filter: 'bandpass', freq, to: freq * 0.7, q: 2.2 });
      }
    },
  },
  bossSpawn: {
    length: 1,
    rule: { max: 1, gap: 0.5, vital: true },
    play(kit, at) {
      for (const delay of [0, 0.45]) {
        const spec = { at: at + delay, length: 0.42, attack: 0.08 };
        tone(kit, { ...spec, gain: 0.3, wave: 'sawtooth', freq: 82, to: 62 });
        noise(kit, { ...spec, gain: 0.2, filter: 'lowpass', freq: 400 });
      }
    },
  },
  bossDown: {
    length: 1,
    rule: { max: 1, gap: 0.5, vital: true },
    play(kit, at) {
      noise(kit, { at, length: 0.7, gain: 0.45, filter: 'lowpass', freq: 3000, to: 150 });
      notes(kit, at + 0.2, CHIME.slice(0, 4), 0.1, { gain: 0.24, length: 0.5 });
    },
  },
  dead: {
    length: 1,
    rule: { max: 1, gap: 1, vital: true },
    play: (kit, at) => notes(kit, at, [392, 311.13, 233.08], 0.22, { gain: 0.25, length: 0.5 }),
  },
  won: {
    length: 1.4,
    rule: { max: 1, gap: 1, vital: true },
    play: (kit, at) => notes(kit, at, CHIME, 0.13, { gain: 0.26, length: 0.6 }),
  },
} satisfies Record<string, Sound>;
