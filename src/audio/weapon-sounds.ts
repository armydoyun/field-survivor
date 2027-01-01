/** 무기가 나갈 때, 맞히고 지울 때의 작은 소리. */
import { tap } from './sound-shape.ts';
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';

export const WEAPON_SOUNDS = {
  pencil: {
    length: 0.07,
    rule: { max: 2, gap: 0.07 },
    play(kit, at) {
      noise(kit, { at, length: 0.065, gain: 0.07, filter: 'bandpass', freq: 3800, to: 2400, q: 2 });
    },
  },
  ruler: {
    length: 0.18,
    rule: { max: 2, gap: 0.04 },
    play(kit, at) {
      const spec = { at, length: 0.17, gain: 0.17, attack: 0.05, q: 1.1 };
      noise(kit, { ...spec, filter: 'bandpass', freq: 500, to: 2600 });
    },
  },
  stapler: {
    length: 0.07,
    rule: { max: 2, gap: 0.08 },
    play(kit, at) {
      tap(kit, at, 3000, 0.14, 0.018);
      tap(kit, at + 0.032, 1800, 0.12, 0.022);
      tone(kit, { at, length: 0.04, gain: 0.05, wave: 'square', freq: 170 });
    },
  },
  band: {
    length: 0.16,
    rule: { max: 2, gap: 0.1 },
    play(kit, at) {
      tone(kit, { at, length: 0.15, gain: 0.12, wave: 'triangle', freq: 340, to: 130 });
    },
  },
  plane: {
    length: 0.24,
    rule: { max: 2, gap: 0.15 },
    play(kit, at) {
      const spec = { at, length: 0.23, gain: 0.09, attack: 0.06 };
      noise(kit, { ...spec, filter: 'lowpass', freq: 2200, to: 500 });
    },
  },
  rub: {
    length: 0.22,
    rule: { max: 2, gap: 0.12 },
    play(kit, at) {
      for (const delay of [0, 0.1]) {
        const spec = { at: at + delay, length: 0.1, gain: 0.08, attack: 0.03, q: 0.8 };
        noise(kit, { ...spec, filter: 'bandpass', freq: 1500, to: 900 });
      }
    },
  },
  tape: {
    length: 0.16,
    rule: { max: 2, gap: 0.12 },
    play(kit, at) {
      const spec = { at, length: 0.15, gain: 0.08, attack: 0.05, q: 1.6 };
      noise(kit, { ...spec, filter: 'bandpass', freq: 900, to: 1900 });
    },
  },
  peel: {
    length: 0.24,
    rule: { max: 2, gap: 0.2 },
    play(kit, at) {
      const spec = { at, length: 0.22, gain: 0.12, attack: 0.04, q: 2.4 };
      noise(kit, { ...spec, filter: 'bandpass', freq: 1300, to: 3400 });
      tap(kit, at + 0.2, 800, 0.08, 0.03);
    },
  },
  tick: {
    length: 0.04,
    rule: { max: 1, gap: 0.12 },
    play: (kit, at) => tap(kit, at, 2200, 0.05),
  },
  hit: {
    length: 0.05,
    rule: { max: 3, gap: 0.045 },
    play: (kit, at) => tap(kit, at, 1100 + Math.random() * 500, 0.09),
  },
  kill: {
    length: 0.12,
    rule: { max: 3, gap: 0.05 },
    play(kit, at) {
      noise(kit, { at, length: 0.11, gain: 0.15, filter: 'lowpass', freq: 1400, to: 300 });
      tap(kit, at + 0.025, 2600, 0.05, 0.03);
    },
  },
} satisfies Record<string, Sound>;
