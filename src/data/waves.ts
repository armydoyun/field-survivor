import type { WaveData } from './schema.ts';

/**
 * 등장량과 상한은 GAME.md 9절의 표를 따른다.
 * 구성은 1단계에 있는 적(먼지 · 책벌레 · 클립)만 쓴다. 마지막 줄은 죽을 때까지 이어진다.
 */
export const WAVES: readonly WaveData[] = [
  { from: 0, rate: 1, cap: 30, enemies: [{ id: 'dust', weight: 1 }] },
  {
    from: 60,
    rate: 1.8,
    cap: 60,
    enemies: [
      { id: 'dust', weight: 3 },
      { id: 'bug', weight: 2 },
    ],
  },
  { from: 180, rate: 2.5, cap: 90, enemies: mixed() },
  { from: 300, rate: 3, cap: 120, enemies: mixed() },
  { from: 420, rate: 4, cap: 170, enemies: mixed() },
  { from: 600, rate: 5.5, cap: 230, enemies: mixed() },
  { from: 780, rate: 8, cap: 300, enemies: mixed() },
];

function mixed(): WaveData['enemies'] {
  return [
    { id: 'dust', weight: 5 },
    { id: 'bug', weight: 3 },
    { id: 'clip', weight: 2 },
  ];
}
