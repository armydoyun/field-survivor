/** 판에서 번 골드. */
import { GOLD } from '../data/rules.ts';
import { tierRules } from '../data/tiers.ts';
import type { GameState } from './types.ts';

const SECONDS_PER_MINUTE = 60;

/** 판이 끝났을 때 받는 골드 */
export function earnedGold(state: Readonly<GameState>): number {
  const kills = state.stats.kills / GOLD.killsPerGold;
  const minutes = Math.floor(state.time / SECONDS_PER_MINUTE) * GOLD.perMinute;
  // 용돈과 덧칠의 비율은 곱하지 않고 더한다.
  const rate = 1 + state.mods.gold + tierRules(state.config.tier).gold;
  return Math.floor((kills + minutes + state.stats.bonusGold) * rate);
}
