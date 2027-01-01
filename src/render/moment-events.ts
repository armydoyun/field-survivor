/** 판의 순간 → 연출: 줍기 · 회복 · 피격 · 레벨업 · 보스 등장. */
import type { GameEvent, GameState, Point } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import { addItem } from './item-events.ts';
import { COLOR } from './palette.ts';
import { burst } from './particles.ts';

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

function addPickup(fx: Effects, event: EventOf<'pickup'>, state: Readonly<GameState>): void {
  const { player } = state;
  if (event.kind === 'chest') {
    burst(fx.particles, event, { count: 30, speed: 220, color: COLOR.mine, shape: 'dash' });
    burst(fx.particles, event, { count: 20, speed: 160, color: COLOR.wood });
    fx.rings.push({ x: event.x, y: event.y, radius: 70, color: COLOR.mine, age: 0, total: 0.5 });
    return;
  }
  if (event.kind === 'star') {
    burst(fx.particles, event, { count: 14, speed: 180, color: COLOR.xp, shape: 'dash' });
    return;
  }
  if (event.kind !== 'xp') {
    addItem(fx, event.kind, state);
    return;
  }
  // 올가미로 멀리서 먹은 경험치는 초록 가루로 알린다.
  if (Math.hypot(event.x - player.x, event.y - player.y) > player.radius * 3) {
    burst(fx.particles, event, { count: 5, speed: 150, color: COLOR.xp });
  }
}

/** 플레이어 위에 작게. 반올림해 0이면 띄우지 않는다. */
function addHeal(fx: Effects, amount: number, { x, y }: Point): void {
  const shown = Math.round(amount * 10) / 10;
  if (shown === 0) return;
  const text = `체력 +${shown}`;
  fx.labels.push({ x, y: y - 24, text, size: 15, color: COLOR.xp, age: 0, total: 0.9 });
}

export function addMoment(fx: Effects, event: GameEvent, state: Readonly<GameState>): void {
  const { player } = state;
  if (event.type === 'pickup') addPickup(fx, event, state);
  if (event.type === 'heal') addHeal(fx, event.amount, player);
  if (event.type === 'hurt') {
    fx.hurt = 1;
    fx.shake = Math.max(fx.shake, 6);
    burst(fx.particles, player, { count: 12, speed: 160, color: COLOR.danger });
  }
  if (event.type === 'levelup') {
    const { x, y } = player;
    fx.rings.push({ x, y, radius: 90, color: COLOR.mine, age: 0, total: 0.55 });
  }
  if (event.type === 'boss' && event.phase === 'spawn') fx.shake = Math.max(fx.shake, 8);
}
