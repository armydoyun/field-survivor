/** 영구 강화의 효과와 가격. */
import type { MetaData } from './schema.ts';

/** 올릴 때마다 드는 골드(GAME.md 10절). 최대 레벨이 낮은 항목은 앞에서부터 쓴다. */
const PRICES = [100, 200, 350, 550, 800] as const;

/** 영구 강화. 판을 만들 때 RunConfig.meta의 레벨만큼 적용된다. */
export const META: readonly MetaData[] = [
  { id: 'paper', name: '튼튼한 종이', maxLevel: 5, perLevel: { maxHp: 16 }, prices: PRICES },
  { id: 'stationery', name: '좋은 문구', maxLevel: 5, perLevel: { damage: 0.08 }, prices: PRICES },
  { id: 'hand', name: '가벼운 손', maxLevel: 5, perLevel: { speed: 0.03 }, prices: PRICES },
  { id: 'arm', name: '긴 팔', maxLevel: 5, perLevel: { magnetFlat: 10 }, prices: PRICES },
  { id: 'allowance', name: '용돈', maxLevel: 5, perLevel: { gold: 0.1 }, prices: PRICES },
  {
    id: 'rewrite',
    name: '다시 쓰기',
    maxLevel: 3,
    perLevel: { rerolls: 1 },
    prices: PRICES.slice(0, 3),
  },
];
