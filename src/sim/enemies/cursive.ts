/** 흘림 글씨: 느리게 걷다가 내 선에 닿으면 선을 타고 빠르게 온다. 타고 있으면 닫을 때 함께 맞는다. */
import { CURSIVE } from '../../data/enemies.ts';
import { TICK } from '../../data/rules.ts';
import { closestOnSegment, distance, mix } from '../geometry.ts';
import type { Enemy, EnemyDef, GameState, Point } from '../types.ts';
import { advance, angleTo } from './steer.ts';

/** 선에서 가장 가까운 자리. index는 그 토막의 끝점이다. */
interface Spot {
  point: Point;
  index: number;
  gap: number;
}

/** 탈 수 있는 선에서 가장 가까운 자리. 선이 없거나 쉬는 중(재사용 대기)이면 null */
function spotOn({ trail }: Readonly<GameState>, at: Point): Spot | null {
  if (trail.cooldown > 0 || trail.length <= 0) return null;
  let best: Spot | null = null;
  for (let index = 1; index < trail.points.length; index += 1) {
    const point = closestOnSegment(at, trail.points[index - 1], trail.points[index]);
    const gap = distance(at, point);
    if (!best || gap < best.gap) best = { point, index, gap };
  }
  return best;
}

/** 선을 따라 머리(내 점) 쪽으로 step만큼 간 자리 */
function along(points: readonly Point[], spot: Spot, step: number): Point {
  let { point } = spot;
  let left = step;
  for (let index = spot.index; index < points.length; index += 1) {
    const reach = distance(point, points[index]);
    if (reach > left) return mix(point, points[index], left / reach);
    left -= reach;
    point = points[index];
  }
  return { x: point.x, y: point.y };
}

export const cursive: EnemyDef = {
  id: 'cursive',
  /** 선이 사라지거나 쉬거나 멀어지면 내린다. 멈춰 있는 동안에도 본다. */
  linger({ state }, enemy: Enemy) {
    if (!enemy.memory.riding) return;
    const spot = spotOn(state, enemy);
    if (!spot || spot.gap > enemy.radius + CURSIVE.slack) delete enemy.memory.riding;
  },
  update({ state }, enemy) {
    const spot = spotOn(state, enemy);
    if (spot && spot.gap <= enemy.radius) enemy.memory.riding = 1;
    if (!enemy.memory.riding || !spot) {
      advance(enemy, angleTo(enemy, state.player), enemy.speed);
      return;
    }
    const next = along(state.trail.points, spot, CURSIVE.ride * TICK);
    // 머리에 다 오면 바라보는 쪽을 그대로 둔다.
    if (distance(spot.point, next) > 0) enemy.angle = angleTo(spot.point, next);
    enemy.x = next.x;
    enemy.y = next.y;
  },
  clings(enemy) {
    return enemy.memory.riding === 1;
  },
};
