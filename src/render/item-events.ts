/** 이벤트 → 연출: 낙서 상자와 문구 아이템. */
import type { GameEvent, GameState } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import { COLOR } from './palette.ts';
import { burst } from './particles.ts';

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

export function addBox(fx: Effects, { phase, x, y }: EventOf<'box'>): void {
  if (phase === 'open') fx.opened.push({ x, y, age: 0 });
  if (phase === 'gone') {
    burst(fx.particles, { x, y }, { count: 10, speed: 60, color: COLOR.inkSoft, shape: 'crumb' });
  }
}

/** 주운 아이템이 무엇을 했는지 보인다. */
export function addItem(
  fx: Effects,
  kind: EventOf<'pickup'>['kind'],
  { player }: Readonly<GameState>,
): void {
  const { x, y } = player;
  if (kind === 'whiteout') fx.whiteout = { age: 0, ghosts: [] };
  if (kind === 'candy') {
    burst(fx.particles, player, { count: 14, speed: 130, color: COLOR.candy, shape: 'dash' });
  }
  if (kind === 'broom') {
    fx.rings.push({ x, y, radius: 220, color: COLOR.xp, age: 0, total: 0.5, inward: true });
  }
}

/** 수정액이 지운 적. 띠가 지나갈 때 덮인다. */
export function addErased(fx: Effects, event: EventOf<'kill'>): void {
  const { x, y, radius, angle, enemy, target } = event;
  fx.whiteout?.ghosts.push({ x, y, radius, angle, foe: enemy, seed: target });
}
