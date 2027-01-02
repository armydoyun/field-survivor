/** 감싸기가 통한 소리: 펴기 · 닦기 · 종이 걸림 · 멈춤 · 뚜껑 닫기. */
import { notes, tap } from './sound-shape.ts';
import type { Sound } from './sound-shape.ts';
import { noise, tone } from './synth.ts';

/** 구겨진 종이가 바스락 펴진다. */
const unfold: Sound = {
  length: 0.7,
  rule: { max: 1, gap: 0.3, vital: true },
  play(kit, at) {
    for (let crackle = 0; crackle < 7; crackle += 1) {
      tap(kit, at + crackle * 0.045, 1600 + ((crackle * 977) % 2400), 0.3, 0.035);
    }
    noise(kit, { at: at + 0.25, length: 0.3, gain: 0.3, filter: 'highpass', freq: 900, to: 3000 });
    notes(kit, at + 0.3, [587.33, 880], 0.08, { gain: 0.22, length: 0.3 });
  },
};

/** 젖은 바닥을 뽀드득 닦는다. */
const wipe: Sound = {
  length: 0.5,
  rule: { max: 1, gap: 0.15, vital: true },
  play(kit, at) {
    for (const delay of [0, 0.14]) {
      const spec = { at: at + delay, length: 0.13, attack: 0.03, q: 7 };
      noise(kit, { ...spec, gain: 0.42, filter: 'bandpass', freq: 800, to: 2300 });
    }
    tone(kit, { at: at + 0.26, length: 0.2, gain: 0.2, wave: 'sine', freq: 660, to: 990 });
  },
};

/** 톱니에 종이가 끼어 덜컥 멈춘다. */
const jam: Sound = {
  length: 0.8,
  rule: { max: 1, gap: 0.3, vital: true },
  play(kit, at) {
    for (let grind = 0; grind < 5; grind += 1) {
      const from = at + grind * (0.055 + grind * 0.012);
      tone(kit, { at: from, length: 0.05, gain: 0.3, wave: 'square', freq: 130 - grind * 14 });
      tap(kit, from, 2400, 0.22, 0.03);
    }
    tone(kit, { at: at + 0.45, length: 0.3, gain: 0.42, wave: 'sine', freq: 130, to: 50 });
  },
};

/** 똑, 딱, 하던 박자가 턱 멎는다. */
const halt: Sound = {
  length: 0.8,
  rule: { max: 1, gap: 0.3, vital: true },
  play(kit, at) {
    for (const [delay, freq] of [
      [0, 1180],
      [0.12, 880],
    ]) {
      tone(kit, { at: at + delay, length: 0.06, gain: 0.3, wave: 'triangle', freq });
    }
    tone(kit, { at: at + 0.26, length: 0.35, gain: 0.44, wave: 'sine', freq: 150, to: 60 });
    notes(kit, at + 0.34, [587.33, 783.99], 0.08, { gain: 0.18, length: 0.3 });
  },
};

/** 뚜껑이 딸깍 닫힌다. */
const cap: Sound = {
  length: 0.7,
  rule: { max: 1, gap: 0.3, vital: true },
  play(kit, at) {
    tap(kit, at, 3200, 0.4, 0.03);
    tap(kit, at + 0.07, 1500, 0.45, 0.05);
    tone(kit, { at: at + 0.09, length: 0.22, gain: 0.34, wave: 'sine', freq: 260, to: 120 });
    notes(kit, at + 0.24, [659.25, 987.77], 0.08, { gain: 0.2, length: 0.3 });
  },
};

export const WRAP_SOUNDS = { unfold, wipe, jam, halt, cap } satisfies Record<string, Sound>;
