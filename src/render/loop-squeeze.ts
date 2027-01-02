/** 조여들기의 연출: 선이 안으로 줄고, 바깥의 적이 끌려 들어오며, 지나온 자리에 옅은 선과 속도선이 남는다. */
import { centroid, closestOnSegment, distance } from '../sim/index.ts';
import type { Point } from '../sim/types.ts';
import type { Ink } from './ink.ts';
import { fillRibbon, penSpots } from './pen-stroke.ts';
import type { Spot } from './pen-stroke.ts';
import { drawRim } from './loop-rim.ts';
import type { Rim } from './loop-rim.ts';
import type { Pen } from './sketch.ts';

/** 선이 줄어드는 시간. 이 사이에는 지우개가 아무것도 지우지 않는다. */
export const SQUEEZE_TIME = 0.15;
/** 처음 자리의 옅은 선과 속도선이 걷히는 시간 */
const TRACE_TIME = 0.4;
/** 아무리 작은 고리도 이 크기 아래로는 줄이지 않는다. */
const SMALLEST = 0.7;
/** 속도선을 세우는 적의 수, 길이 · 두 줄의 사이 · 몸에서 띄우는 거리(px) */
const DASHED = 8;
const DASH = 14;
const DASH_APART = 4;
const DASH_GAP = 4;

export interface Squeeze {
  /** 다 줄었을 때의 크기(1이면 선은 그대로다) */
  scale: number;
  center: Point;
  slides: Slide[];
  dashes: Spot[][];
}

/** 끌려 들어오는 적 하나 */
interface Slide {
  body: Point;
  from: Point;
  to: Point;
}

function nearest(point: Point, loop: readonly Point[]): Point {
  let best = loop[0];
  let previous = loop[loop.length - 1];
  for (const next of loop) {
    const spot = closestOnSegment(point, previous, next);
    if (distance(point, spot) < distance(point, best)) best = spot;
    previous = next;
  }
  return best;
}

/** 적의 바깥쪽에 나란한 두 줄 */
function speedLines(from: Point, radius: number, away: Point): Spot[][] {
  return [-DASH_APART, DASH_APART].map((side) => {
    const ends = [radius + DASH_GAP, radius + DASH_GAP + DASH].map((out) => ({
      x: from.x + away.x * out - away.y * side,
      y: from.y + away.y * out + away.x * side,
    }));
    return penSpots(ends, { tail: 1, head: 3.5 });
  });
}

/** 닫힐 때 한 번 셈한다. pulled는 조인 거리 덕분에 닿은 적들. 이펙트를 줄이면 적만 끌려온다. */
export function createSqueeze(
  loop: readonly Point[],
  pull: number,
  pulled: readonly (Point & { radius: number })[],
  calm: boolean,
): Squeeze {
  const center = centroid(loop);
  const mean = loop.reduce((sum, point) => sum + distance(point, center), 0) / loop.length;
  const scale = calm ? 1 : Math.max(SMALLEST, 1 - pull / mean);
  const dashes: Spot[][] = [];
  const slides = pulled.map((body, index) => {
    const from = { x: body.x, y: body.y };
    const edge = nearest(from, loop);
    const gap = distance(edge, center) || 1;
    const away = { x: (edge.x - center.x) / gap, y: (edge.y - center.y) / gap };
    // 줄어든 선의 안쪽에 몸이 반 넘게 들어간다.
    const depth = (calm ? 0 : pull) + body.radius * 0.6;
    const to = { x: edge.x - away.x * depth, y: edge.y - away.y * depth };
    if (!calm && index < DASHED) dashes.push(...speedLines(from, body.radius, away));
    return { body, from, to };
  });
  return { scale, center, slides, dashes };
}

export function shrunk(loop: readonly Point[], { scale, center }: Squeeze): Point[] {
  return loop.map(({ x, y }) => ({
    x: center.x + (x - center.x) * scale,
    y: center.y + (y - center.y) * scale,
  }));
}

/** 점점 빨라지며 조여든 정도(0 ~ 1) */
function tightened(age: number): number {
  return Math.min(1, age / SQUEEZE_TIME) ** 2;
}

export function slideIn({ slides }: Squeeze, age: number): void {
  const ratio = tightened(age);
  for (const { body, from, to } of slides) {
    body.x = from.x + (to.x - from.x) * ratio;
    body.y = from.y + (to.y - from.y) * ratio;
  }
}

/** 가운데를 붙잡고 times배로 그린다. */
export function scaled(pen: Pen, { x, y }: Point, times: number, draw: () => void): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(times, times);
  pen.translate(-x, -y);
  draw();
  pen.restore();
}

/** 줄어드는 중인 크기. 줄어든 고리에 곱하면 처음에는 그은 고리다. */
export function tension({ scale }: Squeeze, age: number): number {
  return 1 / scale + (1 - 1 / scale) * tightened(age);
}

/** 선이 처음 있던 자리의 옅은 선과 적이 끌려온 속도선 */
export function drawTrace(pen: Pen, squeeze: Squeeze, rim: Rim, ink: Ink, age: number): void {
  if (squeeze.scale === 1 || age >= TRACE_TIME) return;
  const left = 1 - age / TRACE_TIME;
  pen.globalAlpha = 0.28 * left;
  scaled(pen, squeeze.center, 1 / squeeze.scale, () => drawRim(pen, rim, ink, 1));
  pen.globalAlpha = left;
  pen.fillStyle = ink.main;
  for (const spots of squeeze.dashes) {
    fillRibbon(pen, spots, 0, spots.length - 1, 1);
  }
  pen.globalAlpha = 1;
}
