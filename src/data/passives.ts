import type { PassiveData, PassiveId } from './schema.ts';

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
    perLevel: { maxHp: 20, regen: 0.3 },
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
];

export function passiveData(id: PassiveId): PassiveData {
  const data = PASSIVES.find((passive) => passive.id === id);
  if (!data) throw new Error(`도구 데이터가 없다: ${id}`);
  return data;
}
