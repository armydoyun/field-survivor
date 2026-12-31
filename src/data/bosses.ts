/** 보스의 체력 · 골드와 패턴 수치, 감싸기 수치. */
import type { BossData, BossId } from './schema.ts';

/** 이름 · 체력 · 골드는 GAME.md 9 · 10절. 보스의 체력과 피해에는 시간 배율이 없다. */
export const BOSSES: readonly BossData[] = [
  {
    id: 'crumple',
    name: '구겨진 뭉치',
    hp: 1100,
    speed: 70,
    damage: 15,
    xp: 40,
    radius: 46,
    heavy: true,
    gold: 50,
  },
  {
    id: 'spill',
    name: '쏟아진 잉크',
    hp: 1500,
    speed: 45,
    damage: 16,
    xp: 80,
    radius: 56,
    heavy: true,
    gold: 100,
  },
  {
    id: 'shredder',
    name: '파쇄기',
    hp: 6000,
    speed: 40,
    damage: 20,
    xp: 0,
    radius: 64,
    heavy: true,
    gold: 200,
    final: true,
  },
];

/** 화면 밖으로 이만큼 멀어지면 서둘러 따라온다. */
export const CHASE = { far: 560, haste: 3 } as const;

/** 구겨진 뭉치: 걷다가 예고선을 긋고 굴러 돌진한다. 멈출 때마다 종이 조각을 뿌린다. */
export const CRUMPLE = {
  walk: 2.4,
  triggerRange: 480,
  windup: 1,
  dashSpeed: 480,
  dashTime: 0.95,
  rest: 1.8,
  scraps: 10,
  scrapSpeed: 150,
  scrapRadius: 7,
  scrapDamage: 7,
  scrapLife: 3,
} as const;

/** 쏟아진 잉크: 바닥에 웅덩이를 만들고 잉크 방울을 부른다. */
export const SPILL = {
  puddleFirst: 2,
  puddleEvery: 3.6,
  puddles: 4,
  /** 첫 웅덩이는 플레이어 발밑, 나머지는 이 거리 안 */
  spread: 210,
  puddleRadius: 52,
  puddleWarn: 1.2,
  puddleLife: 3.5,
  puddleDamage: 10,
  summonFirst: 6,
  summonEvery: 12,
  summons: 3,
  /** 부른 방울이 이만큼 살아 있으면 더 부르지 않는다. */
  summonLimit: 8,
  summonGap: 30,
} as const;

/** 파쇄기: 빨아들이고, 칼날 띠를 긋는다. 체력이 절반 아래면 더 빠르다. */
export const SHREDDER = {
  walk: 4,
  windup: 0.8,
  suckTime: 3.5,
  /** 플레이어를 끌어당기는 속도. 플레이어보다 느리다. */
  pull: 90,
  rest: 1.2,
  bladeFirst: 2,
  bladeEvery: 4.5,
  blades: 2,
  /** 띠가 놓이는 방향의 수. 4면 가로 · 세로 · 두 대각선 */
  bladeAngles: 4,
  bladeLength: 1700,
  bladeWidth: 54,
  bladeWarn: 1.2,
  bladeLife: 0.35,
  bladeDamage: 16,
  /** 플레이어를 겨누지 않는 띠가 비켜 가는 거리 */
  bladeOffset: 210,
  /** 체력이 이 비율 아래면 화난다. */
  rageAt: 0.5,
  rageHaste: 1.4,
  rageBlades: 3,
} as const;

/**
 * 보스를 감싸기(UPDATE-1.md 2절). 몸 전체가 고리 안에 들어와야 한다.
 * hold는 기절 · 멈춤 시간이고, 그동안 받는 피해에 damageRate를 곱한다.
 */
export const WRAP = {
  /** 같은 보스에게 다시 통하기까지. 닦기에는 없다. */
  cooldown: 10,
  unfold: { hold: 3, damageRate: 1.5 },
  jam: { hold: 4, damageRate: 1.5 },
  /** 웅덩이 하나를 지울 때 보스가 잃는 최대 체력의 비율 */
  wipe: { bossHp: 0.05 },
} as const;

export function bossData(id: BossId): BossData {
  const data = BOSSES.find((boss) => boss.id === id);
  if (!data) throw new Error(`보스 데이터가 없다: ${id}`);
  return data;
}
