/** 고른 선 색(도장 보상)에서 render가 쓰는 두 가지 농도를 만든다. */
import { INKS } from '../data/inks.ts';
import type { InkId } from '../data/schema.ts';
import { COLOR } from './palette.ts';

export interface Ink {
  /** 선과 올가미 연출의 색 */
  main: string;
  /** 옅은 바탕 · 쉬는 선 */
  soft: string;
}

/** 옅은 색을 만들 때 종이 쪽으로 섞는 비율 */
const FADE = 0.6;

/** #rrggbb 두 색을 섞어 #rrggbb로 돌려준다. 다시 섞을 수 있어야 해서 blend를 쓰지 않는다. */
function mix(from: string, to: string, ratio: number): string {
  const channel = (color: string, at: number) => parseInt(color.slice(at, at + 2), 16);
  const mixed = [1, 3, 5].map((at) =>
    Math.round(channel(from, at) + (channel(to, at) - channel(from, at)) * ratio)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${mixed.join('')}`;
}

export function inkOf(id: InkId): Ink {
  const main = INKS.find((ink) => ink.id === id)?.color ?? COLOR.mine;
  // 처음 색은 GAME.md의 값을 그대로 쓴다.
  const soft = main === COLOR.mine ? COLOR.mineSoft : mix(main, COLOR.paperBright, FADE);
  return { main, soft };
}
