/** 회복량에 걸리는 배율(초당 회복 · 회복 카드 · 올가미의 별)과, 별이 주는 회복. */
import { LOOP } from '../data/rules.ts';
import { tierRules } from '../data/tiers.ts';
import type { GameState } from './types.ts';

export function healRate(state: GameState): number {
  return 1 + tierRules(state.config.tier).healing;
}

/** 올가미로 별을 얻을 만큼 지웠을 때. 이미 가득이면 알리지 않는다. */
export function healByStar(state: GameState): void {
  const { player } = state;
  const amount = Math.min(LOOP.starHeal * healRate(state), player.maxHp - player.hp);
  if (player.hp <= 0 || amount <= 0) return;
  player.hp += amount;
  state.events.push({ type: 'heal', amount });
}
