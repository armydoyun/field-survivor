/** 문구 아이템: 어느 것이 나오는가, 주웠을 때 하는 일(UPDATE-9.md 4절). */
import { CANDY_HEAL, ITEMS } from '../../data/items.ts';
import { PICKUP, VIEW } from '../../data/rules.ts';
import type { ItemId } from '../../data/schema.ts';
import { addPickup, isWalkedTo } from '../drops.ts';
import { healRate } from '../healing.ts';
import { nextRandom } from '../rng.ts';
import type { GameState, PickupKind, Point } from '../types.ts';

export function isItem(kind: PickupKind): kind is ItemId {
  return ITEMS.some(({ id }) => id === kind);
}

/** 비율대로 하나를 골라 그 자리에 놓는다. */
export function dropItem(state: GameState, x: number, y: number): void {
  let roll = nextRandom(state) * ITEMS.reduce((sum, item) => sum + item.weight, 0);
  const found = ITEMS.find((item) => {
    roll -= item.weight;
    return roll < 0;
  });
  addPickup(state, (found ?? ITEMS[0]).id, x, y, 0);
}

/** 플레이어가 보는 화면 안인가. 몸이 걸쳐 있어도 안이다. */
function onScreen({ player }: GameState, { x, y }: Point, reach: number): boolean {
  return (
    Math.abs(x - player.x) <= VIEW.width / 2 + reach &&
    Math.abs(y - player.y) <= VIEW.height / 2 + reach
  );
}

function eatCandy(state: GameState): void {
  const { player } = state;
  player.hp = Math.min(player.maxHp, player.hp + CANDY_HEAL * healRate(state));
}

/** 바닥의 경험치와 별이 어디에 있든 끌려온다. */
export function sweep(state: GameState): void {
  for (const pickup of state.pickups) {
    if (!isWalkedTo(pickup.kind)) pickup.pull = Math.max(pickup.pull, PICKUP.pullSpeed);
  }
}

/** 화면 안의 일반 적과 적 탄을 지운다. 정예 · 보스 · 예고 · 웅덩이는 그대로다. */
function whiteOut(state: GameState): void {
  for (const enemy of state.enemies) {
    if (enemy.rank !== 'normal' || enemy.hp <= 0) continue;
    if (!onScreen(state, enemy, enemy.radius)) continue;
    // 처치와 경험치는 다음 틱의 죽음 정리가 센다. 올가미의 덤은 없다.
    enemy.hp = 0;
    enemy.killer = 'item';
  }
  const caught = state.hazards.filter((hazard) => hazard.isBullet && onScreen(state, hazard, 0));
  state.hazards = state.hazards.filter((hazard) => !caught.includes(hazard));
  for (const { owner, x, y, vx, vy, shape } of caught) {
    const radius = shape.type === 'band' ? shape.width / 2 : shape.radius;
    state.events.push({ type: 'erase', owner, x, y, radius, angle: Math.atan2(vy, vx) });
  }
}

export function useItem(state: GameState, id: ItemId): void {
  if (id === 'candy') eatCandy(state);
  if (id === 'broom') sweep(state);
  if (id === 'whiteout') whiteOut(state);
}
