import { TICK } from '../../data/rules.ts';
import type { Enemy, Point } from '../types.ts';

export function angleTo(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** 바라보는 방향을 바꾸고 그쪽으로 한 틱 간다. */
export function advance(enemy: Enemy, angle: number, speed: number): void {
  enemy.angle = angle;
  enemy.x += Math.cos(angle) * speed * TICK;
  enemy.y += Math.sin(angle) * speed * TICK;
}
