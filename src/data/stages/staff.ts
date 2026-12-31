/** 2지면 '오선지': 웨이브 줄 · 정예 · 보스 등장 시각(UPDATE-5.md 3절). 아직 #debug로만 들어간다. */
import type { BossId, EnemyId, PackData, StageData, WaveData, WaveEntry } from '../schema.ts';

/** 아직 없는 적과 보스의 자리. 1.5-2 · 1.5-3에서 새 id로 바꾼다. */
const NOTE: EnemyId = 'clip';
const PAIR: EnemyId = 'pin';
const STACCATO: EnemyId = 'pin';
const REST: EnemyId = 'smudge';
const METRONOME: BossId = 'shredder';

const DUST_PACK: PackData = { size: 6, radius: 40 };

const dust: WaveEntry = { id: 'dust', weight: 6, pack: DUST_PACK };
const note: WaveEntry = { id: NOTE, weight: 1.2 };
const bug: WaveEntry = { id: 'bug', weight: 2.4 };
const pair: WaveEntry = { id: PAIR, weight: 1 };
const blot: WaveEntry = { id: 'blot', weight: 2 };
const staccato: WaveEntry = { id: STACCATO, weight: 1 };
const rest: WaveEntry = { id: REST, weight: 1 };

/** 등장 속도와 상한은 1지면의 표에서 시작한다. 마지막 줄은 최종 보스전이다. */
const WAVES: readonly WaveData[] = [
  { from: 0, rate: 1.4, cap: 40, enemies: [dust, note] },
  { from: 60, rate: 2.4, cap: 80, enemies: [dust, note, bug] },
  { from: 180, rate: 2.7, cap: 110, enemies: [dust, note, bug, pair] },
  { from: 300, rate: 2.7, cap: 160, enemies: [dust, note, bug, pair, blot] },
  { from: 420, rate: 3.4, cap: 200, enemies: [dust, note, bug, pair, blot, staccato] },
  { from: 600, rate: 4.4, cap: 250, enemies: [dust, note, bug, pair, blot, staccato, rest] },
  { from: 780, rate: 6, cap: 300, enemies: [dust, note, bug, pair, blot, staccato, rest] },
  { from: 900, rate: 2, cap: 80, enemies: [dust, note], fixedRate: true },
];

export const STAFF: StageData = {
  id: 'staff',
  name: '오선지',
  paper: 'staff',
  opening: { enemy: 'dust', distance: 280, pack: DUST_PACK },
  waves: WAVES,
  events: [
    { at: 120, type: 'elite', enemy: NOTE, count: 1 },
    { at: 240, type: 'ring', enemy: 'dust', count: 32 },
    { at: 300, type: 'boss', boss: 'crumple' },
    { at: 360, type: 'elite', enemy: PAIR, count: 1 },
    // 음표 행진(사방에서 여덟 줄)이 들어올 자리. 그때까지는 떼로 둔다.
    { at: 480, type: 'swarm', enemy: 'bug', count: 40 },
    { at: 600, type: 'boss', boss: 'spill' },
    { at: 660, type: 'elite', enemy: STACCATO, count: 1 },
    { at: 780, type: 'ring', enemy: 'bug', count: 36 },
    { at: 840, type: 'elite', enemy: REST, count: 1 },
    { at: 840, type: 'elite', enemy: PAIR, count: 1 },
    { at: 900, type: 'boss', boss: METRONOME },
  ],
  finalBoss: METRONOME,
};
