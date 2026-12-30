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
    id: 'inkwell',
    name: '잉크통',
    text: '선이 길어지고 올가미가 세진다.',
    maxLevel: 5,
    perLevel: { trail: 0.2, loopDamage: 0.15 },
  },
];

export function passiveData(id: PassiveId): PassiveData {
  const data = PASSIVES.find((passive) => passive.id === id);
  if (!data) throw new Error(`도구 데이터가 없다: ${id}`);
  return data;
}
