import type { BossData, BossId } from './schema.ts';

/** 이름 · 체력 · 골드는 GAME.md 9 · 10절. 나머지는 임시값이며 2A가 정한다. */
export const BOSSES: readonly BossData[] = [
  {
    id: 'crumple',
    name: '구겨진 뭉치',
    hp: 1200,
    speed: 70,
    damage: 20,
    xp: 40,
    radius: 46,
    heavy: true,
    gold: 50,
  },
  {
    id: 'spill',
    name: '쏟아진 잉크',
    hp: 4000,
    speed: 40,
    damage: 22,
    xp: 80,
    radius: 56,
    heavy: true,
    gold: 100,
  },
  {
    id: 'shredder',
    name: '파쇄기',
    hp: 15000,
    speed: 35,
    damage: 28,
    xp: 0,
    radius: 64,
    heavy: true,
    gold: 200,
  },
];

export function bossData(id: BossId): BossData {
  const data = BOSSES.find((boss) => boss.id === id);
  if (!data) throw new Error(`보스 데이터가 없다: ${id}`);
  return data;
}
