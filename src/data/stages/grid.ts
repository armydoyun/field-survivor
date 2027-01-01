/** 1지면 '모눈': 웨이브 줄 · 정예 · 보스 등장 시각. */
import type {
  OpeningData,
  PackData,
  StageData,
  WaveData,
  WaveEntry,
  WaveEventData,
} from '../schema.ts';

const DUST_PACK: PackData = { size: 6, radius: 40 };

/** 올가미를 바로 써 볼 수 있게 처음부터 하나 있다. 위아래에 나와도 시간 표시에 겹치지 않는 거리 */
export const OPENING: OpeningData = { enemy: 'dust', distance: 280, pack: DUST_PACK };

const dust = (weight: number): WaveEntry => ({ id: 'dust', weight, pack: DUST_PACK });

/** 등장량 · 상한 · 구성은 GAME.md 9절의 표를 따른다. 마지막 줄은 최종 보스전이다. */
export const WAVES: readonly WaveData[] = [
  { from: 0, rate: 1.4, cap: 40, enemies: [dust(1)] },
  { from: 60, rate: 2.4, cap: 80, enemies: [dust(3), { id: 'bug', weight: 2 }] },
  {
    from: 180,
    rate: 2.7,
    cap: 110,
    enemies: [dust(6), { id: 'bug', weight: 2.4 }, { id: 'clip', weight: 1.2 }],
  },
  {
    from: 300,
    rate: 2.7,
    cap: 160,
    enemies: [
      dust(6),
      { id: 'bug', weight: 2.4 },
      { id: 'clip', weight: 1.2 },
      { id: 'blot', weight: 2 },
    ],
  },
  {
    from: 420,
    rate: 2.8,
    cap: 200,
    enemies: [
      dust(6),
      { id: 'bug', weight: 2.4 },
      { id: 'clip', weight: 1.2 },
      { id: 'blot', weight: 2 },
      { id: 'pin', weight: 0.7 },
    ],
  },
  { from: 600, rate: 2.8, cap: 250, enemies: everyone() },
  { from: 780, rate: 3, cap: 300, enemies: everyone() },
  { from: 900, rate: 1.6, cap: 80, enemies: [dust(3), { id: 'bug', weight: 2 }], fixedRate: true },
];

function everyone(): WaveEntry[] {
  return [
    dust(6),
    { id: 'bug', weight: 2.4 },
    { id: 'clip', weight: 1.2 },
    { id: 'blot', weight: 1.5 },
    { id: 'pin', weight: 1 },
    { id: 'smudge', weight: 0.7 },
  ];
}

/** 정해진 시각의 사건(GAME.md 9절). 시각 순서로 적는다. */
export const EVENTS: readonly WaveEventData[] = [
  { at: 90, type: 'box' },
  { at: 120, type: 'elite', enemy: 'dust', count: 1 },
  { at: 190, type: 'quiz' },
  { at: 210, type: 'box' },
  { at: 240, type: 'ring', enemy: 'dust', count: 32 },
  { at: 300, type: 'boss', boss: 'crumple' },
  { at: 360, type: 'elite', enemy: 'clip', count: 1 },
  { at: 390, type: 'box' },
  { at: 420, type: 'quiz' },
  { at: 480, type: 'swarm', enemy: 'bug', count: 60 },
  { at: 540, type: 'box' },
  { at: 600, type: 'boss', boss: 'spill' },
  { at: 660, type: 'elite', enemy: 'pin', count: 1 },
  { at: 690, type: 'box' },
  { at: 720, type: 'quiz' },
  { at: 780, type: 'ring', enemy: 'blot', count: 24 },
  { at: 810, type: 'box' },
  { at: 840, type: 'elite', enemy: 'smudge', count: 1 },
  { at: 840, type: 'elite', enemy: 'blot', count: 1 },
  { at: 900, type: 'boss', boss: 'shredder' },
];

export const GRID: StageData = {
  id: 'grid',
  name: '모눈',
  paper: 'grid',
  opening: OPENING,
  waves: WAVES,
  events: EVENTS,
  finalBoss: 'shredder',
};
