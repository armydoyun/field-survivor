/** 소리 하나의 모양과, 여러 소리가 함께 쓰는 재료. */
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
export const CHIME = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];

export function notes(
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
export function tap(kit: Kit, at: number, freq: number, gain: number, length = 0.04): void {
  noise(kit, { at, length, gain, filter: 'bandpass', freq, q: 1.4 });
}
