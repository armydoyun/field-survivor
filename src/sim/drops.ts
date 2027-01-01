/** 주울 것을 떨어뜨린다. 너무 많으면 합친다. */
import { PICKUP } from '../data/rules.ts';
import type { GameState, Pickup, PickupKind } from './types.ts';

const RADIUS: Record<PickupKind, number> = {
  xp: PICKUP.radius,
  star: PICKUP.starRadius,
  chest: PICKUP.chestRadius,
  candy: PICKUP.itemRadius,
  broom: PICKUP.itemRadius,
  whiteout: PICKUP.itemRadius,
};

/** 걸어가서 줍는 것은 끌려오지도, 올가미에 흡수되지도, 합쳐지지도 않는다. */
export function isWalkedTo(kind: PickupKind): boolean {
  return kind !== 'xp' && kind !== 'star';
}

/** 바닥에 너무 많이 쌓이면 가장 오래된 경험치를 새것에 합친다. 값은 잃지 않는다. */
function mergeOldest(state: GameState): number {
  if (state.pickups.length < PICKUP.limit) return 0;
  const index = state.pickups.findIndex((pickup) => pickup.kind === 'xp');
  if (index < 0) return 0;
  const [oldest] = state.pickups.splice(index, 1);
  return oldest.value;
}

export function addPickup(
  state: GameState,
  kind: PickupKind,
  x: number,
  y: number,
  value: number,
): Pickup {
  const merged = isWalkedTo(kind) ? 0 : mergeOldest(state);
  const pickup: Pickup = {
    id: state.nextId,
    kind,
    x,
    y,
    px: x,
    py: y,
    radius: RADIUS[kind],
    value: value + merged,
    pull: 0,
    absorbed: false,
  };
  state.nextId += 1;
  state.pickups.push(pickup);
  return pickup;
}
