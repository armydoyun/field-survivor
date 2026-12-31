/** 일반 적의 체력 · 속도와 행동 수치, 정예 배율. */
import type { EnemyData, FoeId } from './schema.ts';

export const ENEMIES: readonly EnemyData[] = [
  { id: 'dust', name: '먼지', hp: 24, speed: 60, damage: 3, xp: 1, radius: 11 },
  { id: 'bug', name: '책벌레', hp: 14, speed: 110, damage: 3, xp: 1, radius: 9 },
  { id: 'blot', name: '잉크 방울', hp: 32, speed: 50, damage: 4, xp: 2, radius: 13 },
  { id: 'clip', name: '클립', hp: 34, speed: 55, damage: 4, xp: 3, radius: 14 },
  { id: 'pin', name: '압정병', hp: 26, speed: 45, damage: 4, xp: 3, radius: 12 },
  { id: 'smudge', name: '얼룩', hp: 110, speed: 35, damage: 9, xp: 5, radius: 22, heavy: true },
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

/** 잉크 방울: 죽으면 작은 둘로 갈라진다. 작은 것은 더 갈라지지 않는다. */
export const BLOT = {
  children: 2,
  /** 갈라진 자리에서 좌우로 벌어지는 거리 */
  split: 12,
  /** 원래 체력 · 크기 · 속도에 대한 비율 */
  childHp: 0.35,
  childSize: 0.65,
  childSpeed: 1.25,
  childXp: 1,
} as const;

/** 압정병: 거리를 두고 빨간 점을 쏜다. */
export const PIN = {
  /** 이보다 멀면 다가가고, flee보다 가까우면 물러난다. */
  keep: 240,
  flee: 170,
  /** 이 안에 있을 때만 쏜다. 화면 밖에서 맞지 않게 한다. */
  range: 420,
  interval: 3.3,
  bulletDamage: 4,
  bulletSpeed: 150,
  bulletRadius: 6,
  bulletLife: 4,
} as const;

/** 정예: 같은 적의 체력 8배 · 크기 1.6배. 죽으면 도장 상자 */
export const ELITE = { hp: 8, size: 1.6, xp: 5 } as const;

export function enemyData(id: FoeId): EnemyData {
  const data = ENEMIES.find((enemy) => enemy.id === id);
  if (!data) throw new Error(`적 데이터가 없다: ${id}`);
  return data;
}
