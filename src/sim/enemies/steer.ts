/** 적과 보스가 함께 쓰는 방향 · 걷기 · 공격 알림. */
import { TICK } from '../../data/rules.ts';
import type { Enemy, FoeAttack, Point, SimContext } from '../types.ts';

export function angleTo(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** 바라보는 방향을 바꾸고 그쪽으로 한 틱 간다. */
export function advance(enemy: Enemy, angle: number, speed: number): void {
  enemy.angle = angle;
  enemy.x += Math.cos(angle) * speed * TICK;
  enemy.y += Math.sin(angle) * speed * TICK;
}

/** 몸으로 하는 공격의 예고(warn)나 시작(act)을 알린다. */
export function announce(
  ctx: SimContext,
  enemy: Enemy,
  attack: FoeAttack,
  phase: 'warn' | 'act',
  duration = 0,
): void {
  const { id: target, type: foe, x, y, angle } = enemy;
  ctx.emit({ type: 'attack', phase, attack, foe, target, x, y, angle, duration });
}
