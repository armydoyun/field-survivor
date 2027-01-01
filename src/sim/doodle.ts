/** 이번 판의 낙서를 적는다: 지나온 길 · 적을 지운 고리 · 보스를 잡은 자리. 규칙과 난수에는 손대지 않는다. */
import { DOODLE, TICK } from '../data/rules.ts';
import { closestOnSegment, distance, mix } from './geometry.ts';
import type { Doodle, GameState, Point } from './types.ts';

const pointAt = (list: readonly number[], index: number): Point => ({
  x: list[index],
  y: list[index + 1],
});

const near = (point: Point, from: Point, to: Point, reach: number): boolean =>
  distance(point, closestOnSegment(point, from, to)) <= reach;

/** 곧은 점부터 걸러 DOODLE.thinned개까지 줄인다. 모자라면 어긋남을 두 배씩 늘린다. */
function thin(path: readonly number[]): number[] {
  let points = Array.from({ length: path.length / 2 }, (_, index) => pointAt(path, index * 2));
  for (let reach = DOODLE.straight * 2; points.length > DOODLE.thinned; reach *= 2) {
    const kept = [points[0]];
    for (let index = 1; index < points.length - 1; index += 1) {
      const from = kept[kept.length - 1];
      // 하나를 버리면 다음 점은 남긴다. 한 번에 이어 버리면 모서리가 사라진다.
      if (near(points[index], from, points[index + 1], reach)) index += 1;
      if (index < points.length - 1) kept.push(points[index]);
    }
    kept.push(points[points.length - 1]);
    points = kept;
  }
  return points.flatMap((point) => [point.x, point.y]);
}

/** 앞 토막을 늘려도 지나온 점들이 그 위에 있으면 마지막 점을 옮기고, 꺾였으면 새 점을 더한다. */
function extend(doodle: Doodle, next: Point): void {
  const { path, merged } = doodle;
  const last = pointAt(path, path.length - 2);
  if (path.length >= 2 && last.x === next.x && last.y === next.y) return;
  if (path.length >= 2 * 2 && merged.length < DOODLE.tail * 2) {
    const from = pointAt(path, path.length - 2 * 2);
    const passed = [...merged, last.x, last.y];
    const straight = passed.every(
      (_, index) => index % 2 === 1 || near(pointAt(passed, index), from, next, DOODLE.straight),
    );
    if (straight) {
      doodle.merged = passed;
      path.splice(path.length - 2, 2, next.x, next.y);
      return;
    }
  }
  doodle.merged = [];
  path.push(next.x, next.y);
  if (path.length > DOODLE.path * 2) doodle.path = thin(path);
}

/** 볼 때가 된 틱에 지금 자리를 적는다. */
export function recordPath({ doodle, player, time }: GameState): void {
  if (Math.floor(time / DOODLE.every) === Math.floor((time - TICK) / DOODLE.every)) return;
  extend(doodle, { x: Math.round(player.x), y: Math.round(player.y) });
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
