/** 3지면 '원고지': 웨이브 줄 · 정예 · 보스 등장 시각(UPDATE-11.md 3절). 아직 공개하지 않았다. */
import type { PackData, StageData, WaveData, WaveEntry } from '../schema.ts';

const DUST_PACK: PackData = { size: 6, radius: 40 };

const dust: WaveEntry = { id: 'dust', weight: 6, pack: DUST_PACK };
const bug: WaveEntry = { id: 'bug', weight: 2.4 };
const paren: WaveEntry = { id: 'paren', weight: 1.6 };
const blot: WaveEntry = { id: 'blot', weight: 2 };
const bang: WaveEntry = { id: 'bang', weight: 0.5 };
const ellipsis: WaveEntry = { id: 'ellipsis', weight: 2 };
const cursive: WaveEntry = { id: 'cursive', weight: 1.2 };

/** 등장 속도와 상한은 오선지의 표에서 시작한다. */
const WAVES: readonly WaveData[] = [
  { from: 0, rate: 1.4, cap: 40, enemies: [dust] },
  { from: 60, rate: 2.4, cap: 80, enemies: [dust, bug, paren] },
  { from: 180, rate: 2.7, cap: 110, enemies: [dust, bug, paren, ellipsis] },
  { from: 300, rate: 2.7, cap: 160, enemies: [dust, bug, paren, ellipsis, blot] },
  { from: 420, rate: 3.8, cap: 200, enemies: [dust, bug, paren, ellipsis, blot, cursive] },
  { from: 600, rate: 4.4, cap: 250, enemies: [dust, bug, paren, ellipsis, blot, cursive, bang] },
  { from: 780, rate: 5.6, cap: 300, enemies: [dust, bug, paren, ellipsis, blot, cursive, bang] },
  { from: 900, rate: 2, cap: 80, enemies: [dust], fixedRate: true },
];

export const MANUSCRIPT: StageData = {
  id: 'manuscript',
  name: '원고지',
  needs: { won: 'staff', text: '오선지를 한 번 이기면 열립니다' },
  hidden: true,
  paper: 'manuscript',
  opening: { enemy: 'dust', distance: 280, pack: DUST_PACK },
  waves: WAVES,
  events: [
    { at: 90, type: 'box' },
    { at: 120, type: 'elite', enemy: 'paren', count: 1 },
    { at: 190, type: 'spelling' },
    { at: 210, type: 'box' },
    { at: 240, type: 'ring', enemy: 'dust', count: 32 },
    { at: 300, type: 'boss', boss: 'crumple' },
    { at: 360, type: 'elite', enemy: 'ellipsis', count: 1 },
    { at: 390, type: 'box' },
    { at: 420, type: 'spelling' },
    { at: 480, type: 'march', enemy: 'ellipsis', rows: 8 },
    { at: 540, type: 'box' },
    { at: 600, type: 'boss', boss: 'spill' },
    { at: 660, type: 'elite', enemy: 'cursive', count: 1 },
    { at: 690, type: 'box' },
    { at: 720, type: 'spelling' },
    { at: 780, type: 'ring', enemy: 'bug', count: 36 },
    { at: 810, type: 'box' },
    { at: 840, type: 'elite', enemy: 'paren', count: 1 },
    { at: 840, type: 'elite', enemy: 'cursive', count: 1 },
    { at: 900, type: 'boss', boss: 'redpen' },
  ],
  finalBoss: 'redpen',
};
