/** 소리 하나하나의 모양(파형 · 길이 · 겹침 규칙). */
import { noise, tone } from './synth.ts';
import type { Kit } from './synth.ts';
import type { VoiceRule } from './voices.ts';

export interface Sound {
  /** 울리는 길이(초). 동시 재생 수를 셀 때 쓴다. */
  length: number;
  rule: VoiceRule;
  /** at: 시작 시각, amount: 올가미는 지운 수, 경험치는 이어 먹은 수 */
  play(kit: Kit, at: number, amount: number): void;
}

/** C5에서 위로 쌓는 화음 */
const CHIME = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];

function notes(
  kit: Kit,
  at: number,
  freqs: readonly number[],
  step: number,
  spec: { gain: number; length: number; wave?: OscillatorType },
): void {
  freqs.forEach((freq, index) => {
    const { gain, length, wave = 'triangle' } = spec;
    tone(kit, { at: at + step * index, length, gain, wave, freq });
  });
}

/** 종이를 탁 치는 짧은 소리 */
function tap(kit: Kit, at: number, freq: number, gain: number, length = 0.04): void {
  noise(kit, { at, length, gain, filter: 'bandpass', freq, q: 1.4 });
}

/** 올가미 성공: 종이를 긋는 '착' → 지우개 문지름 → 맑은 오름 화음. 가장 크고 또렷하다. */
const loop: Sound = {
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
const swish: Sound = {
  length: 0.25,
  rule: { max: 1, gap: 0.2, vital: true },
  play(kit, at) {
    noise(kit, { at, length: 0.22, gain: 0.25, filter: 'bandpass', freq: 700, to: 2600 });
    tone(kit, { at, length: 0.12, gain: 0.12, wave: 'triangle', freq: 392 });
  },
};

export const SOUNDS = {
  loop,
  swish,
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

export type SoundName = keyof typeof SOUNDS;
