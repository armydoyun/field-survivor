/** 일반 적의 체력 · 속도와 행동 수치, 정예 배율. */
import type { EnemyData, FoeId } from './schema.ts';

export const ENEMIES: readonly EnemyData[] = [
  { id: 'dust', name: '먼지', hp: 24, speed: 60, damage: 3, xp: 1, radius: 11 },
  { id: 'bug', name: '책벌레', hp: 14, speed: 110, damage: 3, xp: 1, radius: 9 },
  { id: 'blot', name: '잉크 방울', hp: 32, speed: 50, damage: 4, xp: 2, radius: 13 },
  { id: 'clip', name: '클립', hp: 34, speed: 55, damage: 4, xp: 3, radius: 14 },
  { id: 'pin', name: '압정병', hp: 26, speed: 45, damage: 4, xp: 3, radius: 12 },
  { id: 'smudge', name: '얼룩', hp: 110, speed: 35, damage: 7, xp: 5, radius: 22, heavy: true },
  { id: 'note', name: '음표', hp: 24, speed: 80, damage: 4, xp: 1, radius: 11, group: 5 },
  { id: 'pair', name: '쌍음표', hp: 34, speed: 55, damage: 5, xp: 3, radius: 11, group: 2 },
  { id: 'rest', name: '쉼표', hp: 80, speed: 20, damage: 0, xp: 5, radius: 15, limit: 3 },
  { id: 'staccato', name: '스타카토', hp: 30, speed: 0, damage: 6, xp: 3, radius: 13 },
  { id: 'paren', name: '괄호', hp: 30, speed: 55, damage: 5, xp: 2, radius: 15 },
  { id: 'bang', name: '느낌표', hp: 28, speed: 50, damage: 4, xp: 3, radius: 13, limit: 4 },
  { id: 'ellipsis', name: '말줄임표', hp: 20, speed: 65, damage: 4, xp: 1, radius: 10, group: 3 },
  { id: 'cursive', name: '흘림 글씨', hp: 24, speed: 60, damage: 6, xp: 2, radius: 13, limit: 6 },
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

/** 음표와 쌍음표의 기둥 끝: 머리 가운데에서 반지름의 몇 배인가 */
export const STEM = { x: 1, y: -3 } as const;

/** 음표: 한 줄로 곧게 지나간다. */
export const NOTE = {
  /** 앞뒤 간격 */
  gap: 32,
} as const;

/** 쌍음표: 두 머리의 기둥 끝을 보가 잇는다. */
export const PAIR = {
  /** 왼쪽 머리에서 오른쪽 머리까지의 가로 거리와, 오른쪽이 높은 정도. 보의 길이가 80px이 된다. */
  span: 78.8,
  rise: 14,
  /** 한 틱에 제자리로 돌아가는 비율 */
  stiffness: 0.1,
  barWidth: 6,
  /** 둘을 한 고리에 가뒀을 때의 경험치 배율 */
  togetherXp: 2,
} as const;

/** 쉼표: 이 둘레 안에 플레이어가 들어오면 선이 끊긴다. */
export const REST = {
  quiet: 62,
  /** 이보다 짧은 선이 끊긴 것은 알리지 않는다. */
  notice: 40,
} as const;

/** 스타카토: 세 박을 되풀이한다. 서기 → 서서 겨누기 → 뛰기 */
export const STACCATO = {
  cycle: 3,
  /** 내릴 자리를 정하는 박(0부터). 그다음 박에 뛴다. */
  aimBeat: 1,
  leap: 110,
  /** 늦게 뛰기 시작했을 때 이 배까지만 서두른다. */
  hurry: 2,
} as const;

/** 느낌표: 고리에 몸 가운데가 들면 fuse초 뒤 터진다. 올가미 뒤의 무적(1초)보다 길어야 한다. */
export const BANG = {
  fuse: 1.4,
  radius: 90,
  /** 일반 적의 접촉 피해처럼 시간에 따라 커진다. */
  damage: 14,
  /** 터진 자리가 아픈 시간 */
  burst: 0.1,
} as const;

/** 말줄임표: 점 셋이 한 줄로 이어 다닌다. */
export const ELLIPSIS = {
  /** 앞뒤 점의 몸 사이 틈 */
  space: 10,
  /** 뒤처진 점이 따라붙는 빠르기(걷는 속도의 배) */
  catchUp: 1.5,
  /** 하나라도 남기고 이만큼 지나면 다시 셋이 된다. */
  regrow: 3,
  /** 셋을 한 고리에 지웠을 때의 경험치 배율 */
  togetherXp: 2,
} as const;

/** 흘림 글씨: 내 선에 닿으면 선을 타고 온다. */
export const CURSIVE = {
  /** 선 위의 속도 */
  ride: 170,
  /** 타고 있던 것이 선에서 몸 밖으로 이만큼 벗어나면 내린다. */
  slack: 20,
} as const;

/** 정예: 같은 적의 체력 8배 · 크기 1.6배. 죽으면 도장 상자 */
export const ELITE = { hp: 8, size: 1.6, xp: 5 } as const;

export function enemyData(id: FoeId): EnemyData {
  const data = ENEMIES.find((enemy) => enemy.id === id);
  if (!data) throw new Error(`적 데이터가 없다: ${id}`);
  return data;
}
