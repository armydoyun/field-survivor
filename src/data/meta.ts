import type { MetaData } from './schema.ts';

/** 영구 강화. 판을 만들 때 RunConfig.meta의 레벨만큼 적용된다. */
export const META: readonly MetaData[] = [
  { id: 'paper', name: '튼튼한 종이', maxLevel: 5, perLevel: { maxHp: 8 } },
  { id: 'stationery', name: '좋은 문구', maxLevel: 5, perLevel: { damage: 0.04 } },
  { id: 'hand', name: '가벼운 손', maxLevel: 5, perLevel: { speed: 0.03 } },
  { id: 'arm', name: '긴 팔', maxLevel: 5, perLevel: { magnetFlat: 10 } },
  { id: 'allowance', name: '용돈', maxLevel: 5, perLevel: { gold: 0.1 } },
  { id: 'rewrite', name: '다시 쓰기', maxLevel: 3, perLevel: { rerolls: 1 } },
];
