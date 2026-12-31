/** 적의 공격 소리: 예고는 낮게 차오르고, 시작은 짧게 터진다. */
import { tap } from './sound-shape.ts';
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';

/** amount 1이면 보스의 돌진이라 크게 낸다. 클립은 자주 돌진하므로 작게 낸다. */
const dashGain = (amount: number) => (amount > 0 ? 1 : 0.4);

export const FOE_SOUNDS = {
  dashWarn: {
    length: 0.3,
    rule: { max: 1, gap: 0.25 },
    play(kit, at, amount) {
      const gain = 0.2 * dashGain(amount);
      tone(kit, { at, length: 0.28, gain, attack: 0.12, wave: 'sawtooth', freq: 110, to: 190 });
    },
  },
  dash: {
    length: 0.3,
    rule: { max: 2, gap: 0.12 },
    play(kit, at, amount) {
      const gain = 0.28 * dashGain(amount);
      noise(kit, { at, length: 0.28, gain, attack: 0.03, filter: 'lowpass', freq: 2400, to: 250 });
    },
  },
  scatter: {
    length: 0.2,
    rule: { max: 1, gap: 0.15 },
    play(kit, at) {
      for (let piece = 0; piece < 4; piece += 1) {
        tap(kit, at + piece * 0.028, 900 + piece * 420, 0.16, 0.05);
      }
    },
  },
  puddleWarn: {
    length: 0.35,
    rule: { max: 1, gap: 0.3, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.32, gain: 0.2, attack: 0.1, wave: 'sine', freq: 130, to: 320 });
    },
  },
  puddle: {
    length: 0.22,
    rule: { max: 1, gap: 0.2 },
    play(kit, at) {
      noise(kit, { at, length: 0.2, gain: 0.26, filter: 'lowpass', freq: 900, to: 200 });
      tone(kit, { at, length: 0.14, gain: 0.18, wave: 'sine', freq: 240, to: 80 });
    },
  },
  bladeWarn: {
    length: 0.3,
    rule: { max: 1, gap: 0.3, vital: true },
    play(kit, at) {
      for (const delay of [0, 0.14]) {
        const spec = { at: at + delay, length: 0.09, gain: 0.14 };
        tone(kit, { ...spec, wave: 'square', freq: 520 });
      }
    },
  },
  blade: {
    length: 0.25,
    rule: { max: 1, gap: 0.2, vital: true },
    play(kit, at) {
      noise(kit, { at, length: 0.22, gain: 0.38, filter: 'highpass', freq: 5200, to: 1500 });
      tone(kit, { at, length: 0.1, gain: 0.12, wave: 'sawtooth', freq: 900, to: 300 });
    },
  },
  summon: {
    length: 0.35,
    rule: { max: 1, gap: 0.3 },
    play(kit, at) {
      for (let bubble = 0; bubble < 3; bubble += 1) {
        const from = at + bubble * 0.09;
        tone(kit, { at: from, length: 0.11, gain: 0.18, wave: 'sine', freq: 220, to: 480 });
      }
    },
  },
  suckWarn: {
    length: 0.7,
    rule: { max: 1, gap: 0.5, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.68, gain: 0.18, attack: 0.4, wave: 'sawtooth', freq: 55, to: 170 });
    },
  },
  suck: {
    length: 1.2,
    rule: { max: 1, gap: 0.8, vital: true },
    play(kit, at) {
      const spec = { at, length: 1.15, attack: 0.35 };
      noise(kit, { ...spec, gain: 0.3, filter: 'bandpass', freq: 300, to: 1100, q: 1.6 });
      tone(kit, { ...spec, gain: 0.12, wave: 'sawtooth', freq: 170, to: 120 });
    },
  },
  /** 똑 */
  beatWarn: {
    length: 0.1,
    rule: { max: 1, gap: 0.2, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.06, gain: 0.24, wave: 'triangle', freq: 1180, to: 900 });
      tap(kit, at, 2600, 0.14, 0.02);
    },
  },
  /** 딱, 하고 추가 바람을 가른다. */
  beat: {
    length: 0.25,
    rule: { max: 1, gap: 0.2, vital: true },
    play(kit, at) {
      tone(kit, { at, length: 0.08, gain: 0.34, wave: 'triangle', freq: 560, to: 260 });
      noise(kit, { at, length: 0.2, gain: 0.3, filter: 'bandpass', freq: 1800, to: 500 });
    },
  },
  /** 태엽이 천천히 감긴다. */
  holdWarn: {
    length: 1.9,
    rule: { max: 1, gap: 0.5, vital: true },
    play(kit, at) {
      for (let click = 0; click < 5; click += 1) {
        tap(kit, at + click * (0.34 + click * 0.03), 1500 - click * 180, 0.2, 0.03);
      }
    },
  },
  /** 늘임표: 한 음이 길게 남는다. */
  hold: {
    length: 1.6,
    rule: { max: 1, gap: 1, vital: true },
    play(kit, at) {
      const spec = { at, length: 1.5, attack: 0.08, wave: 'sine' } as const;
      tone(kit, { ...spec, gain: 0.2, freq: 440 });
      tone(kit, { ...spec, gain: 0.1, freq: 660 });
    },
  },
  shot: {
    length: 0.06,
    rule: { max: 1, gap: 0.18 },
    play: (kit, at) => {
      tone(kit, { at, length: 0.055, gain: 0.06, wave: 'square', freq: 620, to: 260 });
    },
  },
} satisfies Record<string, Sound>;
