/** 회복량에 걸리는 배율. 초당 회복과 회복 카드가 함께 쓴다. */
import { tierRules } from '../data/tiers.ts';
import type { GameState } from './types.ts';

export function healRate(state: GameState): number {
  return 1 + tierRules(state.config.tier).healing;
}
