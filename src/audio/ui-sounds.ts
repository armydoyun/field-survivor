/** 화면에서 누르고 고를 때의 종이 · 연필 소리. 값은 UPDATE-6.md 3절의 표다. */
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';
import type { Kit } from './synth.ts';

/** 같은 때 겹치는 수만 막는다. 판 안의 소리와 따로 센다. */
const ONCE = { max: 4, gap: 0 };
/** 키를 누르고 있어 이어지는 이동의 간격(초) */
const MOVE_GAP = 0.04;

/** 둔탁하게 한 번 막힌 소리 */
function thud(kit: Kit, at: number): void {
  noise(kit, { at, length: 0.05, gain: 0.2, filter: 'lowpass', freq: 500 });
  tone(kit, { at, length: 0.07, gain: 0.16, wave: 'sine', freq: 130, to: 95 });
}

export const UI_SOUNDS = {
  /** 키보드로 초점을 옮김 */
  move: {
    length: 0.03,
    rule: { max: 4, gap: MOVE_GAP },
    play(kit, at) {
      noise(kit, { at, length: 0.028, gain: 0.22, filter: 'bandpass', freq: 2600, q: 2 });
    },
  },
  press: {
    length: 0.08,
    rule: ONCE,
    play(kit, at) {
      noise(kit, { at, length: 0.045, gain: 0.28, filter: 'bandpass', freq: 1500, q: 1.4 });
      tone(kit, { at, length: 0.08, gain: 0.14, wave: 'sine', freq: 220, to: 130 });
    },
  },
  /** 동그라미를 옮김: 긋고 돌아오는 두 획 */
  circle: {
    length: 0.18,
    rule: ONCE,
    play(kit, at) {
      const stroke = { filter: 'bandpass', q: 2.2 } as const;
      noise(kit, { ...stroke, at, length: 0.09, gain: 0.4, attack: 0.02, freq: 1700, to: 3000 });
      noise(kit, {
        ...stroke,
        at: at + 0.08,
        length: 0.1,
        gain: 0.32,
        attack: 0.015,
        freq: 3100,
        to: 2000,
      });
    },
  },
  back: {
    length: 0.12,
    rule: ONCE,
    play(kit, at) {
      const sweep = { filter: 'lowpass', freq: 2400, to: 500 } as const;
      noise(kit, { ...sweep, at, length: 0.12, gain: 0.32, attack: 0.015 });
    },
  },
  /** 레벨업 카드 고르기 · 다시 뽑기 */
  pick: {
    length: 0.21,
    rule: ONCE,
    play(kit, at) {
      noise(kit, { at, length: 0.05, gain: 0.3, filter: 'lowpass', freq: 1200 });
      tone(kit, { at, length: 0.12, gain: 0.24, wave: 'sine', freq: 190, to: 80 });
      tone(kit, { at: at + 0.07, length: 0.14, gain: 0.14, wave: 'triangle', freq: 783.99 });
    },
  },
  buy: {
    length: 0.35,
    rule: ONCE,
    play(kit, at) {
      noise(kit, { at, length: 0.05, gain: 0.28, filter: 'lowpass', freq: 1400 });
      tone(kit, { at, length: 0.12, gain: 0.26, wave: 'sine', freq: 170, to: 70 });
      tone(kit, { at: at + 0.09, length: 0.22, gain: 0.15, wave: 'triangle', freq: 987.77 });
      tone(kit, { at: at + 0.15, length: 0.2, gain: 0.13, wave: 'triangle', freq: 1318.5 });
    },
  },
  /** 잠긴 것 · 골드가 모자람 · 끝의 값 */
  deny: {
    length: 0.16,
    rule: ONCE,
    play(kit, at) {
      thud(kit, at);
      thud(kit, at + 0.09);
    },
  },
} satisfies Record<string, Sound>;

export type UiSoundName = keyof typeof UI_SOUNDS;
