/** 박자. 판의 시각에서만 셈하므로 따로 기억할 것이 없다. */
import { BEAT, TICK } from '../data/rules.ts';

/** 시작부터 몇 번째 박인가. 시각을 더하며 쌓인 소수점 오차로 한 틱 어긋나지 않게 반 틱을 더한다. */
export function beatAt(time: number): number {
  return Math.floor((time + TICK / 2) / BEAT);
}

/** 이 틱에 새 박이 시작하는가 */
export function beatStarts(time: number): boolean {
  return beatAt(time) !== beatAt(time - TICK);
}
