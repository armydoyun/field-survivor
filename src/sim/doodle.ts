/** 이번 판의 낙서를 적는다: 지나온 길 · 적을 지운 고리 · 보스를 잡은 자리. 규칙과 난수에는 손대지 않는다. */
import { DOODLE, TICK } from '../data/rules.ts';
import { distance, mix } from './geometry.ts';
import type { GameState, Point } from './types.ts';

/** 초가 바뀌는 틱에 지금 자리를 적는다. */
export function recordPath({ doodle, player, time }: GameState): void {
  if (Math.floor(time) === Math.floor(time - TICK)) return;
  doodle.path.push(Math.round(player.x), Math.round(player.y));
}

/** 닫힌 둘레를 길이가 고른 count개의 점으로 줄인다. */
function resample(loop: readonly Point[], count: number): Point[] {
  const sides = loop.map((from, index) => {
    const to = loop[(index + 1) % loop.length];
    return { from, to, length: distance(from, to) };
  });
  const total = sides.reduce((sum, side) => sum + side.length, 0);
  let side = 0;
  let passed = 0;
  return Array.from({ length: count }, (_, index) => {
    const at = (total * index) / count;
    while (side < sides.length - 1 && passed + sides[side].length < at) {
      passed += sides[side].length;
      side += 1;
    }
    const { from, to, length } = sides[side];
    return mix(from, to, length > 0 ? (at - passed) / length : 0);
  });
}

/** 적어 둔 고리를 점으로 되돌린다. */
export function loopPoints(packed: readonly number[]): Point[] {
  const points: Point[] = [];
  let [x, y] = [0, 0];
  for (let index = 0; index < packed.length; index += 2) {
    x += packed[index];
    y += packed[index + 1];
    points.push({ x, y });
  }
  return points;
}

function pack(points: readonly Point[]): number[] {
  let [x, y] = [0, 0];
  return points.flatMap((point) => {
    const next = [Math.round(point.x), Math.round(point.y)];
    const step = [next[0] - x, next[1] - y];
    [x, y] = next;
    return step;
  });
}

function area(packed: readonly number[]): number {
  const points = loopPoints(packed);
  const sum = points.reduce((total, a, index) => {
    const b = points[(index + 1) % points.length];
    return total + a.x * b.y - b.x * a.y;
  }, 0);
  return Math.abs(sum) / 2;
}

/** 너무 많으면 가장 작은 것부터 버린다. */
export function recordLoop({ doodle }: GameState, loop: readonly Point[]): void {
  doodle.loops.push(pack(resample(loop, DOODLE.loopPoints)));
  if (doodle.loops.length <= DOODLE.loops) return;
  const sizes = doodle.loops.map(area);
  doodle.loops.splice(sizes.indexOf(Math.min(...sizes)), 1);
}

export function recordBossSpot({ doodle }: GameState, at: Point): void {
  doodle.bosses.push(Math.round(at.x), Math.round(at.y));
}
