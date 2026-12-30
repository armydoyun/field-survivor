import type { WeaponData, WeaponId, WeaponStats } from './schema.ts';

export const EMPTY_STATS: Readonly<WeaponStats> = {
  damage: 0,
  interval: 0,
  count: 0,
  burst: 0,
  range: 0,
  radius: 0,
  arc: 0,
  speed: 0,
  pierce: 0,
  bounce: 0,
  limit: 0,
  duration: 0,
  tick: 0,
  length: 0,
  width: 0,
  stun: 0,
  push: 0,
};

export const WEAPONS: readonly WeaponData[] = [
  {
    id: 'pencil',
    name: '연필',
    text: '가장 가까운 적에게 심을 쏜다.',
    levels: [
      { damage: 10, interval: 0.8, count: 1, range: 450, speed: 560, radius: 4 },
      { damage: 14 },
      { count: 2 },
      { interval: 0.68 },
      { pierce: 1 },
    ],
    areaStats: [],
    countStats: ['count'],
  },
  {
    id: 'ruler',
    name: '자',
    text: '가는 쪽으로 넓게 휘두른다.',
    levels: [
      { damage: 14, interval: 1.4, count: 1, radius: 90, arc: 150, push: 24 },
      { damage: 20 },
      { radius: 110 },
      { interval: 1.15 },
      { count: 2 },
    ],
    areaStats: ['radius'],
    countStats: ['count'],
  },
];

/** 무기 규칙 파일이 쓰는 나머지 상수 */
export const PENCIL = {
  /** 같은 적을 여러 발로 노릴 때 벌어지는 각도 */
  spread: 0.12,
} as const;

export function weaponData(id: WeaponId): WeaponData {
  const data = WEAPONS.find((weapon) => weapon.id === id);
  if (!data) throw new Error(`무기 데이터가 없다: ${id}`);
  return data;
}
