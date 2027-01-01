/** 도구의 효과와 글. */
import type { Modifiers, PassiveData, PassiveId } from './schema.ts';

export const PASSIVES: readonly PassiveData[] = [
  {
    id: 'lead',
    name: '진한 심',
    text: '모든 무기가 더 아프다.',
    maxLevel: 5,
    perLevel: { damage: 0.1 },
  },
  {
    id: 'coffee',
    name: '커피',
    text: '모든 무기가 더 자주 나간다.',
    maxLevel: 5,
    perLevel: { interval: -0.07 },
  },
  {
    id: 'lens',
    name: '돋보기',
    text: '휘두르고 터지는 범위가 넓어진다.',
    maxLevel: 5,
    perLevel: { area: 0.1 },
  },
  {
    id: 'shoes',
    name: '운동화',
    text: '더 빨리 걷는다.',
    maxLevel: 5,
    perLevel: { speed: 0.07 },
  },
  {
    id: 'magnet',
    name: '자석',
    text: '경험치가 더 멀리서 끌려온다.',
    maxLevel: 5,
    perLevel: { magnetRate: 0.3 },
  },
  {
    id: 'bandage',
    name: '반창고',
    text: '더 튼튼해지고 천천히 낫는다.',
    maxLevel: 5,
    perLevel: { maxHp: 15, regen: 0.05 },
  },
  {
    id: 'inkwell',
    name: '잉크통',
    text: '선이 길어지고 올가미가 세진다.',
    maxLevel: 5,
    perLevel: { trail: 0.2, loopDamage: 0.15 },
  },
  {
    id: 'carbon',
    name: '먹지',
    text: '무기마다 하나씩 더 나간다.',
    maxLevel: 2,
    perLevel: { count: 1 },
  },
  {
    id: 'glue',
    name: '풀',
    text: '내 선에 닿은 적이 느려진다. 보스는 빼고.',
    maxLevel: 3,
    perLevel: {},
    levels: [{ inkSlow: -0.2 }, { inkSlow: -0.35 }, { inkSlow: -0.5 }],
  },
  {
    id: 'echo',
    name: '덧그리기',
    text: '닫은 고리가 잠시 뒤 한 번 더 그려진다.',
    maxLevel: 3,
    perLevel: {},
    levels: [{ echo: 0.3 }, { echo: 0.45 }, { echo: 0.6 }],
  },
  {
    id: 'blotter',
    name: '압지',
    text: '올가미를 더 빨리 다시 쓴다.',
    maxLevel: 3,
    perLevel: {},
    levels: [{ loopCooldown: -0.2 }, { loopCooldown: -0.35 }, { loopCooldown: -0.5 }],
  },
];

/** 그 레벨까지 키운 도구가 주는 합계 */
export function passiveBonus({ perLevel, levels }: PassiveData, level: number): Partial<Modifiers> {
  if (levels) return levels[level - 1] ?? {};
  const total: Partial<Modifiers> = {};
  for (const key of Object.keys(perLevel) as (keyof Modifiers)[]) {
    total[key] = (perLevel[key] ?? 0) * level;
  }
  return total;
}

export function passiveData(id: PassiveId): PassiveData {
  const data = PASSIVES.find((passive) => passive.id === id);
  if (!data) throw new Error(`도구 데이터가 없다: ${id}`);
  return data;
}
