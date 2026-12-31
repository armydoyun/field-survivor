/** 올가미의 소리: 닫힘(가장 크고 또렷하다) · 덧그리기 · 탄 지우기 · 선 끊김. */
import { CHIME, notes } from './sound-shape.ts';
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';

/** 올가미 성공: 종이를 긋는 '착' → 지우개 문지름 → 맑은 오름 화음. 가장 크고 또렷하다. */
export const loop: Sound = {
  length: 0.8,
  rule: { max: 2, gap: 0.1, vital: true },
  play(kit, at, kills) {
    noise(kit, { at, length: 0.09, gain: 0.55, filter: 'highpass', freq: 1800 });
    tone(kit, { at, length: 0.18, gain: 0.55, wave: 'sine', freq: 190, to: 70 });
    for (let stroke = 0; stroke < 4; stroke += 1) {
      const from = at + 0.1 + stroke * 0.09;
      noise(kit, {
        at: from,
        length: 0.085,
        gain: 0.32,
        attack: 0.03,
        filter: 'bandpass',
        freq: stroke % 2 ? 1500 : 900,
        q: 0.9,
      });
    }
    const count = Math.min(CHIME.length, 3 + Math.floor(kills / 2));
    const picked = CHIME.slice(0, count);
    notes(kit, at + 0.05, picked, 0.065, { gain: 0.34, length: 0.45 });
    notes(kit, at + 0.05, picked, 0.065, { gain: 0.12, length: 0.3, wave: 'square' });
  },
};

/** 지운 것 없이 닫힌 고리: 가벼운 종이 소리 */
export const swish: Sound = {
  length: 0.25,
  rule: { max: 1, gap: 0.2, vital: true },
  play(kit, at) {
    noise(kit, { at, length: 0.22, gain: 0.25, filter: 'bandpass', freq: 700, to: 2600 });
    tone(kit, { at, length: 0.12, gain: 0.12, wave: 'triangle', freq: 392 });
  },
};

/** 덧그린 고리: 올가미 소리를 한 번 더, 작고 얇게 */
export const echo: Sound = {
  length: 0.4,
  rule: { max: 2, gap: 0.1, vital: true },
  play(kit, at, kills) {
    noise(kit, { at, length: 0.16, gain: 0.2, filter: 'bandpass', freq: 1400, to: 3200 });
    const count = kills > 0 ? Math.min(CHIME.length, 2 + Math.floor(kills / 3)) : 0;
    const picked = CHIME.slice(0, count).map((freq) => freq * 2);
    notes(kit, at + 0.03, picked, 0.05, { gain: 0.12, length: 0.22 });
  },
};

/** 적 탄이 지워진다: 지우개가 짧게 뽀득 */
export const erase: Sound = {
  length: 0.09,
  rule: { max: 2, gap: 0.06 },
  play(kit, at) {
    noise(kit, { at, length: 0.08, gain: 0.34, filter: 'bandpass', freq: 1100, to: 1900, q: 3 });
  },
};

/** 선이 끊긴다: 실이 튕기듯 짧고 마른 '툭' */
export const cut: Sound = {
  length: 0.12,
  rule: { max: 1, gap: 0.2 },
  play(kit, at) {
    noise(kit, { at, length: 0.03, gain: 0.2, filter: 'highpass', freq: 2400 });
    tone(kit, { at, length: 0.1, gain: 0.2, wave: 'triangle', freq: 330, to: 120 });
  },
};
