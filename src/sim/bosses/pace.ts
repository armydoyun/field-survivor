/** 보스 패턴의 간격. 덧칠이 줄인다. 예고 시간은 줄이지 않는다. */
import { tierRules } from '../../data/tiers.ts';
import type { GameState } from '../types.ts';

export function every(state: GameState, seconds: number): number {
  return seconds * (1 + tierRules(state.config.tier).bossInterval);
}
