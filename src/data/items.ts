/** 문구 아이템: 이름, 나오는 비율, 하는 일의 수치(UPDATE-9.md 4절). */
import type { ItemId } from './schema.ts';

/** weight는 나올 때의 비율. 낙서 상자와 정예가 같은 비율을 쓴다. */
export const ITEMS: readonly { id: ItemId; name: string; weight: number }[] = [
  { id: 'candy', name: '사탕', weight: 40 },
  { id: 'broom', name: '빗자루', weight: 35 },
  { id: 'whiteout', name: '수정액', weight: 25 },
];

/** 사탕이 채우는 체력. 회복 배율을 받는다. */
export const CANDY_HEAL = 30;

/** 정예를 지우면 이 확률로 아이템 하나가 함께 떨어진다. */
export const ELITE_ITEM_CHANCE = 0.25;
