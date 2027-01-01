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
/** 부스러기: 이 간격(점)마다 하나, 가장자리 밖의 이 거리(px)쯤에 */
const CRUMB_EVERY = 5;
const CRUMB_OUT = 11;

/** 점마다 한 번 붙이는 번호. sim의 선에 남아 있는 점은 같은 객체라 꼬리가 잘려도 번호가 그대로다. */
const serials = new WeakMap<Point, number>();

/**
 * nth개마다 하나씩 고른 점과 그 번호. 꼬리(매 틱 새 객체)와 머리(아직 움직인다)는 뺀다.
 * 처음 보는 점은 앞 점의 다음 번호를 받는다.
 */
function every(points: readonly Point[], nth: number): [index: number, serial: number][] {
  const picked: [number, number][] = [];
  let last = -1;
  for (let index = 1; index < points.length - 1; index += 1) {
    last = serials.get(points[index]) ?? last + 1;
    serials.set(points[index], last);
    if (last % nth === 0) picked.push([index, last]);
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
  for (const [index] of every(points, 2)) {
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

/** 길 옆으로 reach만큼 비킨 가장자리 */
export function beside(anchors: readonly Anchor[], reach: (anchor: Anchor) => number): Point[] {
  return anchors.map((anchor) => {
    const off = reach(anchor);
    return { x: anchor.x + anchor.nx * off, y: anchor.y + anchor.ny * off };
  });
}

/** 풀의 부스러기: 드문 점의 양옆에 번갈아. tilt는 타원의 긴 쪽(길 방향에서 조금 기운다) */
export function glueCrumbs(points: readonly Point[]): (Point & { radius: number; tilt: number })[] {
  const anchors = anchorsOf(points);
  return every(points, CRUMB_EVERY).map(([index, serial]) => {
    const { x, y, nx, ny } = anchors[index];
    const side = serial % (CRUMB_EVERY * 2) === 0 ? 1 : -1;
    const out = side * (CRUMB_OUT + ripple(x, y, 0.3, 4) * 2.5);
    const radius = 0.9 + Math.abs(ripple(x, y, 0.21, 6)) * 1.3;
    const tilt = Math.atan2(-nx, ny) + ripple(y, x, 0.19, 3) * 0.5;
    return { x: x + nx * out, y: y + ny * out, radius, tilt };
  });
}

/** 선을 따라 조건에 맞는 동안 이어지는 점 묶음들. 꼬리 점은 쓰지 않는다. */
function runsAlong(points: readonly Point[], at: (anchor: Anchor) => Point | null): Point[][] {
  const runs: Point[][] = [];
  let run: Point[] = [];
  const close = () => {
    if (run.length > 1) runs.push(run);
    run = [];
  };
  for (const anchor of anchorsOf(points).slice(1)) {
    const point = at(anchor);
    if (point) run.push(point);
    else close();
  }
  close();
  return runs;
}

/** 풀의 마른 붓결 한 줄(k번째): 선에서 off만큼 옆에, 끊기며 조금 흔들린다. */
export function streakRuns(points: readonly Point[], off: number, k: number): Point[][] {
  return runsAlong(points, ({ x, y, nx, ny }) => {
    if (ripple(x, y, 0.07, k * 2.7) < -0.1) return null;
    const side = off + ripple(x, y, 0.09, k) * 1.6;
    return { x: x + nx * side, y: y + ny * side };
  });
}

/** 굵은 마커의 마른 줄: 선에서 side만큼 옆에, 드문드문 */
export function dryRuns(points: readonly Point[], side: number): Point[][] {
  return runsAlong(points, ({ x, y, nx, ny }) =>
    ripple(x, y, 0.045, side) < 0.25 ? null : { x: x + nx * side, y: y + ny * side },
  );
}
