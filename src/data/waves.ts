import type { OpeningData, PackData, WaveData, WaveEntry } from './schema.ts';

const DUST_PACK: PackData = { size: 6, radius: 40 };

/** 올가미를 바로 써 볼 수 있게 처음부터 하나 있다. */
export const OPENING: OpeningData = { enemy: 'dust', distance: 350, pack: DUST_PACK };

/**
 * 등장량과 상한은 GAME.md 9절의 표를 따른다.
 * 구성은 1단계에 있는 적(먼지 · 책벌레 · 클립)만 쓴다. 마지막 줄은 죽을 때까지 이어진다.
 * 뭉치로 나올지는 줄마다 pack을 적거나 빼서 정한다.
 */
export const WAVES: readonly WaveData[] = [
  { from: 0, rate: 1, cap: 30, enemies: [{ id: 'dust', weight: 1, pack: DUST_PACK }] },
  {
    from: 60,
    rate: 1.8,
    cap: 60,
    enemies: [
      { id: 'dust', weight: 3, pack: DUST_PACK },
      { id: 'bug', weight: 2 },
    ],
  },
  { from: 180, rate: 2.5, cap: 90, enemies: mixed() },
  { from: 300, rate: 3, cap: 120, enemies: mixed() },
  { from: 420, rate: 4, cap: 170, enemies: mixed() },
  { from: 600, rate: 5.5, cap: 230, enemies: mixed() },
  { from: 780, rate: 8, cap: 300, enemies: mixed() },
];

function mixed(): WaveEntry[] {
  return [
    { id: 'dust', weight: 5, pack: DUST_PACK },
    { id: 'bug', weight: 3 },
    { id: 'clip', weight: 2 },
  ];
}
