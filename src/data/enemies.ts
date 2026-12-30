import type { EnemyData, FoeId } from './schema.ts';

export const ENEMIES: readonly EnemyData[] = [
  { id: 'dust', name: '먼지', hp: 12, speed: 60, damage: 8, xp: 1, radius: 11 },
  { id: 'bug', name: '책벌레', hp: 6, speed: 110, damage: 6, xp: 1, radius: 9 },
  { id: 'clip', name: '클립', hp: 30, speed: 55, damage: 14, xp: 3, radius: 14 },
];

/** 책벌레: 플레이어 쪽을 기준으로 좌우로 꺾으며 온다. */
export const BUG = {
  /** 꺾는 최대 각도 */
  sway: 0.95,
  /** 꺾는 빠르기(rad/s) */
  frequency: 5,
} as const;

/** 클립: 멈춰서 예고한 뒤 그 방향으로 곧게 돌진한다. */
export const CLIP = {
  triggerRange: 250,
  windup: 0.8,
  dashSpeed: 260,
  dashTime: 1.15,
  rest: 1.4,
} as const;

export function enemyData(id: FoeId): EnemyData {
  const data = ENEMIES.find((enemy) => enemy.id === id);
  if (!data) throw new Error(`적 데이터가 없다: ${id}`);
  return data;
}
