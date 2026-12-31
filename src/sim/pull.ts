/** 무기에 끌려 미끄러지는 적. 한 번에 옮기지 않고 틱마다 조금씩, 플레이어 쪽으로는 다가오지 않게 옮긴다. */
import { TICK } from '../data/rules.ts';
import { distance, mix } from './geometry.ts';
import type { Enemy, Point } from './types.ts';

/** spot이 player에게서 reach보다 가까우면 같은 방향의 reach만큼 떨어진 자리로 밀어낸다. */
function keepAway(spot: Point, player: Point, reach: number): Point {
  const gap = distance(spot, player);
  // 플레이어와 똑같은 자리는 밀어낼 방향이 없다.
  return gap >= reach || gap === 0 ? spot : mix(player, spot, reach / gap);
}

/** time초에 걸쳐 to 쪽으로 rate(0 ~ 1)만큼 끌려가기 시작한다. 무거운 적은 끌려오지 않는다. */
export function startPull(
  enemy: Enemy,
  to: Point,
  rate: number,
  time: number,
  player: Point,
): void {
  if (enemy.heavy) return;
  const goal = keepAway(mix(enemy, to, rate), player, distance(enemy, player));
  enemy.pull = { x: goal.x, y: goal.y, speed: distance(enemy, goal) / time, left: time };
}

/** 한 틱 미끄러진다. 곧은 길이 플레이어 곁을 지나거나 플레이어가 움직여도 더 가까워지지 않는다. */
export function tickPull(enemy: Enemy, player: Point): void {
  const { pull } = enemy;
  if (!pull) return;
  const gap = distance(enemy, pull);
  if (gap > 0) {
    const next = mix(enemy, pull, Math.min(1, (pull.speed * TICK) / gap));
    const spot = keepAway(next, player, distance(enemy, player));
    enemy.x = spot.x;
    enemy.y = spot.y;
  }
  pull.left -= TICK;
  if (pull.left <= 0) enemy.pull = null;
}
