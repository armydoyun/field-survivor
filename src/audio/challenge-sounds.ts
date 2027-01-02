/** 지면 고유 사건: 시작 · 빈칸 채움(맞춤법을 맞힘) · 틀림 · 박의 똑딱 · '딱!' · 상. */
import { notes, tap } from './sound-shape.ts';
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';

export const CHALLENGE_SOUNDS = {
  /** 책상을 두 번 두드리고 두 음이 묻는다. */
  challengeStart: {
    length: 0.6,
    rule: { max: 1, gap: 0.5, vital: true },
    play(kit, at) {
      tap(kit, at, 900, 0.3);
      tap(kit, at + 0.12, 900, 0.3);
      notes(kit, at + 0.24, [587.33, 880], 0.12, { gain: 0.18, length: 0.24 });
    },
  },
  /** 연필로 동그라미를 치고 맑은 음 */
  blank: {
    length: 0.45,
    rule: { max: 3, gap: 0.08, vital: true },
    play(kit, at) {
      const spec = { at, length: 0.16, gain: 0.22, attack: 0.04 };
      noise(kit, { ...spec, filter: 'bandpass', freq: 2400, to: 4200, q: 1.2 });
      notes(kit, at + 0.14, [783.99, 1046.5], 0.07, { gain: 0.17, length: 0.22 });
    },
  },
  /** 맞춤법을 틀림: 낮은 두 음이 내려간다. 벌이 아니라 작게. */
  misspelt: {
    length: 0.4,
    rule: { max: 2, gap: 0.2, vital: true },
    play(kit, at) {
      notes(kit, at, [392, 311.13], 0.12, { gain: 0.16, length: 0.22 });
    },
  },
  /** 박의 똑딱. 작고 짧다. */
  beatTick: {
    length: 0.08,
    rule: { max: 1, gap: 0.3, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.05, gain: 0.16, wave: 'square', freq: 1500, to: 1100 });
      tap(kit, at, 2600, 0.14);
    },
  },
  /** '딱!': 나무를 치는 소리와 높은 음 */
  clack: {
    length: 0.35,
    rule: { max: 2, gap: 0.2, vital: true },
    play(kit, at) {
      tap(kit, at, 1700, 0.5, 0.05);
      notes(kit, at + 0.02, [1318.5, 1760], 0.05, { gain: 0.2, length: 0.2 });
    },
  },
  /** 상을 받았다. */
  solved: {
    length: 0.8,
    rule: { max: 1, gap: 0.5, vital: true },
    play(kit, at) {
      notes(kit, at, [523.25, 659.25, 783.99, 1046.5], 0.09, { gain: 0.2, length: 0.35 });
    },
  },
} satisfies Record<string, Sound>;
