/** 2지면 '오선지': 웨이브 줄 · 정예 · 보스 등장 시각(UPDATE-5.md 3절). */
import type { PackData, StageData, WaveData, WaveEntry } from '../schema.ts';

const DUST_PACK: PackData = { size: 6, radius: 40 };

const dust: WaveEntry = { id: 'dust', weight: 6, pack: DUST_PACK };
const note: WaveEntry = { id: 'note', weight: 3 };
const bug: WaveEntry = { id: 'bug', weight: 2.4 };
const pair: WaveEntry = { id: 'pair', weight: 2.6 };
const blot: WaveEntry = { id: 'blot', weight: 2 };
const staccato: WaveEntry = { id: 'staccato', weight: 2.2 };
const rest: WaveEntry = { id: 'rest', weight: 0.3 };

/** 등장 속도와 상한은 1지면의 표에서 시작한다. 마지막 줄은 최종 보스전이다. */
const WAVES: readonly WaveData[] = [
  { from: 0, rate: 1.4, cap: 40, enemies: [dust, note] },
  { from: 60, rate: 2.4, cap: 80, enemies: [dust, note, bug] },
  { from: 180, rate: 2.7, cap: 110, enemies: [dust, note, bug, pair] },
  { from: 300, rate: 2.7, cap: 160, enemies: [dust, note, bug, pair, blot] },
  { from: 420, rate: 3.8, cap: 200, enemies: [dust, note, bug, pair, blot, staccato] },
  { from: 600, rate: 4.4, cap: 250, enemies: [dust, note, bug, pair, blot, staccato, rest] },
  { from: 780, rate: 5.6, cap: 300, enemies: [dust, note, bug, pair, blot, staccato, rest] },
  { from: 900, rate: 2.6, cap: 100, enemies: [dust, note, pair, staccato], fixedRate: true },
];

export const STAFF: StageData = {
  id: 'staff',
  name: '오선지',
  needs: { wins: 1, text: '모눈을 한 번 이기면 열립니다' },
  paper: 'staff',
  opening: { enemy: 'dust', distance: 280, pack: DUST_PACK },
  waves: WAVES,
  events: [
    { at: 90, type: 'box' },
    { at: 120, type: 'elite', enemy: 'note', count: 1 },
    { at: 190, type: 'beat' },
    { at: 210, type: 'box' },
    { at: 240, type: 'ring', enemy: 'dust', count: 32 },
    { at: 300, type: 'boss', boss: 'crumple' },
    { at: 360, type: 'elite', enemy: 'pair', count: 1 },
    { at: 390, type: 'box' },
    { at: 420, type: 'beat' },
    { at: 480, type: 'march', enemy: 'note', rows: 8 },
    { at: 540, type: 'box' },
    { at: 600, type: 'boss', boss: 'spill' },
    { at: 660, type: 'elite', enemy: 'staccato', count: 1 },
    { at: 690, type: 'box' },
    { at: 720, type: 'beat' },
    { at: 780, type: 'ring', enemy: 'bug', count: 36 },
    { at: 810, type: 'box' },
    { at: 840, type: 'elite', enemy: 'rest', count: 1 },
    { at: 840, type: 'elite', enemy: 'pair', count: 1 },
    { at: 900, type: 'boss', boss: 'metronome' },
  ],
  finalBoss: 'metronome',
};
