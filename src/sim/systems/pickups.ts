/** 주울 것이 끌려오고 먹히는 것. */
import { PICKUP, PLAYER, TICK } from '../../data/rules.ts';
import { isWalkedTo } from '../drops.ts';
import { distance } from '../geometry.ts';
import type { GameState, Pickup } from '../types.ts';
import { openChest } from './chest.ts';
import { isItem, useItem } from './items.ts';

export function magnetRadius(state: GameState): number {
  return PLAYER.magnet * (1 + state.mods.magnetRate) + state.mods.magnetFlat;
}

/** 흡수 반경에 한 번 들면 끝까지 끌려온다. 먹었으면 true */
function pull(state: GameState, pickup: Pickup, magnet: number): boolean {
  const { player } = state;
  pickup.px = pickup.x;
  pickup.py = pickup.y;
  if (pickup.absorbed) return true;
  const gap = distance(pickup, player);
  if (gap <= player.radius + pickup.radius) return true;
  if (isWalkedTo(pickup.kind)) return false;
  if (pickup.pull === 0 && gap > magnet) return false;
  pickup.pull = Math.max(PICKUP.pullSpeed, pickup.pull + PICKUP.pullGain * TICK);
  const step = Math.min(gap, pickup.pull * TICK);
  pickup.x += ((player.x - pickup.x) / gap) * step;
  pickup.y += ((player.y - pickup.y) / gap) * step;
  return false;
}

export function collectPickups(state: GameState): void {
  const magnet = magnetRadius(state);
  state.pickups = state.pickups.filter((pickup) => {
    if (!pull(state, pickup, magnet)) return true;
    state.player.xp += pickup.value;
    const { kind, x, y, value } = pickup;
    state.events.push({ type: 'pickup', kind, x, y, value });
    if (kind === 'chest') openChest(state);
    if (isItem(kind)) useItem(state, kind);
    return false;
  });
}
