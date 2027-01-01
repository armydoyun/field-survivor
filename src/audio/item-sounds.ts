/** 낙서 상자를 열 때와 문구 아이템을 주울 때. */
import { notes } from './sound-shape.ts';
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';

export const ITEM_SOUNDS = {
  /** 골판지 뚜껑이 들썩이고 두 음이 오른다. */
  boxOpen: {
    length: 0.45,
    rule: { max: 2, gap: 0.1, vital: true },
    play(kit, at) {
      noise(kit, { at, length: 0.09, gain: 0.28, filter: 'lowpass', freq: 900 });
      noise(kit, { at: at + 0.07, length: 0.07, gain: 0.16, filter: 'bandpass', freq: 2200 });
      notes(kit, at + 0.14, [659.25, 987.77], 0.08, { gain: 0.18, length: 0.22 });
    },
  },
  /** 사탕 껍질이 바스락거리고 따뜻한 음 */
  candy: {
    length: 0.5,
    rule: { max: 1, gap: 0.2, vital: true },
    play(kit, at) {
      for (const delay of [0, 0.05, 0.11]) {
        noise(kit, { at: at + delay, length: 0.03, gain: 0.12, filter: 'highpass', freq: 5000 });
      }
      notes(kit, at + 0.14, [523.25, 659.25, 783.99], 0.06, { gain: 0.16, length: 0.24 });
    },
  },
  /** 빗질 두 번 */
  broom: {
    length: 0.6,
    rule: { max: 1, gap: 0.3, vital: true },
    play(kit, at) {
      for (const delay of [0, 0.28]) {
        const spec = { at: at + delay, length: 0.26, gain: 0.3, attack: 0.1 };
        noise(kit, { ...spec, filter: 'bandpass', freq: 1200, to: 3200, q: 0.9 });
      }
    },
  },
  /** 수정 테이프가 드르륵 밀고 지나간다. */
  whiteout: {
    length: 0.55,
    rule: { max: 1, gap: 0.3, vital: true },
    play(kit, at) {
      const spec = { at, length: 0.45, gain: 0.26, attack: 0.05 };
      noise(kit, { ...spec, filter: 'bandpass', freq: 900, to: 4200, q: 1.4 });
      tone(kit, { at, length: 0.4, gain: 0.1, wave: 'triangle', freq: 220, to: 520 });
    },
  },
} satisfies Record<string, Sound>;
