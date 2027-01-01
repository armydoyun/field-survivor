/**
 * 내 선에 꾸밈(가장자리 · 방울 · 마른 줄 · 쉬는 토막)을 놓는 자리. 세계에 고정되어 있다.
 * sim의 선은 꼬리(첫 점)와 머리(마지막 점)만 움직이고 그 사이의 점은 그대로다. 그래서 길이를 처음부터
 * 재거나 배열의 차례를 세지 않고, 점의 좌표 · 그 점으로 들어오는 토막 · 점에 한 번 붙인 번호로만 정한다.
 */
import type { Point } from '../sim/types.ts';
import { ripple } from './pen-stroke.ts';

/** 선의 한 점과 그 자리의 옆 방향 */
export interface Anchor extends Point {
  nx: number;
  ny: number;
}

/** 쉬는 토막: 점 앞의 이만큼(px)에서 이만큼까지 */
const DASH_FROM = 0;
const DASH_TO = 6;
/** 이 값을 넘는 점에 방울이 튄다. */
const DROP_FROM = 0.45;

/** 점마다 한 번 붙이는 번호. sim의 선에 남아 있는 점은 같은 객체라 꼬리가 잘려도 번호가 그대로다. */
const serials = new WeakMap<Point, number>();

/**
 * 하나 걸러 놓을 점들. 꼬리(매 틱 새 객체)와 머리(아직 움직인다)는 뺀다.
 * 처음 보는 점은 앞 점의 다음 번호를 받는다.
 */
function everyOther(points: readonly Point[]): number[] {
  const picked: number[] = [];
  let last = -1;
  for (let index = 1; index < points.length - 1; index += 1) {
    last = serials.get(points[index]) ?? last + 1;
    serials.set(points[index], last);
    if (last % 2 === 0) picked.push(index);
  }
  return picked;
}

/**
 * 점마다의 옆 방향은 들어오는 토막의 것이다. 다음 점이 생겨도 바뀌지 않는다.
 * 꼬리는 나가는 토막의 것을 쓴다(꼬리가 그 토막 위를 미끄러지므로 방향이 같다).
 */
export function anchorsOf(points: readonly Point[]): Anchor[] {
  let [nx, ny] = [0, 0];
  return points.map((point, index) => {
    const from = points[index === 0 ? 0 : index - 1];
    const to = points[index === 0 ? Math.min(1, points.length - 1) : index];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length > 1e-6) [nx, ny] = [-(to.y - from.y) / length, (to.x - from.x) / length];
    return { x: point.x, y: point.y, nx, ny };
  });
}

/**
 * 쉬는 선의 토막. 점 하나 걸러, 그 점에서 뒤로 잰다. 꼬리가 토막에 닿으면 남은 만큼만 긋는다.
 */
export function restingDashes(points: readonly Point[]): [Point, Point][] {
  const dashes: [Point, Point][] = [];
  for (const index of everyOther(points)) {
    const [before, at] = [points[index - 1], points[index]];
    const length = Math.hypot(at.x - before.x, at.y - before.y);
    if (length <= DASH_FROM) continue;
    const back = (distance: number): Point => {
      const t = Math.min(distance, length) / length;
      const [x, y] = [at.x + (before.x - at.x) * t, at.y + (before.y - at.y) * t];
      return { x: x + ripple(x, y, 0.23, 2) * 1.1, y: y + ripple(y, x, 0.23, 6) * 1.1 };
    };
    dashes.push([back(DASH_TO), back(DASH_FROM)]);
  }
  return dashes;
}

/** 풀의 방울: 드문 점의 옆에 튄다. */
export function glueDrops(points: readonly Point[]): (Point & { radius: number })[] {
  const anchors = anchorsOf(points);
  return everyOther(points)
    .map((index) => anchors[index])
    .filter(({ x, y }) => ripple(x, y, 0.31, 5) >= DROP_FROM)
    .map(({ x, y, nx, ny }) => {
      const reach = ripple(y, x, 0.17, 8) * 11;
      const radius = 1.2 + Math.abs(ripple(x, y, 0.23, 3)) * 1.4;
      return { x: x + nx * reach, y: y + ny * reach, radius };
    });
}

/** 마른 줄: 선에서 side만큼 옆에, 드문드문 이어지는 점 묶음들. 꼬리 점은 쓰지 않는다. */
export function dryRuns(points: readonly Point[], side: number): Point[][] {
  const runs: Point[][] = [];
  let run: Point[] = [];
  const close = () => {
    if (run.length > 1) runs.push(run);
    run = [];
  };
  for (const { x, y, nx, ny } of anchorsOf(points).slice(1)) {
    if (ripple(x, y, 0.045, side) < 0.25) close();
    else run.push({ x: x + nx * side, y: y + ny * side });
  }
  close();
  return runs;
}
