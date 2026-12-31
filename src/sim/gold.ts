/** 판에서 번 골드. */
import { GOLD } from '../data/rules.ts';
import type { GameState } from './types.ts';

const SECONDS_PER_MINUTE = 60;

/** 판이 끝났을 때 받는 골드 */
export function earnedGold(state: Readonly<GameState>): number {
  const kills = state.stats.kills / GOLD.killsPerGold;
  const minutes = Math.floor(state.time / SECONDS_PER_MINUTE) * GOLD.perMinute;
  return Math.floor((kills + minutes + state.stats.bonusGold) * (1 + state.mods.gold));
}
