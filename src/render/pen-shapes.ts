/** 바로 그리는 도형의 펜 결: 살짝 흔들린 윤곽과 필압이 있는 획. 구워 둘 수 없는 무기 이펙트가 쓴다. */
import type { Point } from '../sim/types.ts';
import { penSpots, ripple, traceRibbon } from './pen-stroke.ts';
import { TURN } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 윤곽이 흔들리는 폭(px) */
const WOBBLE = 0.8;
/** 윤곽의 점 사이(px) */
const GAP = 9;
/** 물결의 촘촘함 */
const RATE = 0.09;

/** 장(frame)마다 다른 자리로 살짝 옮긴 점. 같은 장이면 언제나 같다. */
function nudge({ x, y }: Point, frame: number, amp: number): Point {
  const seed = frame * 2.1;
  return { x: x + ripple(x, y, RATE, seed) * amp, y: y + ripple(y, x, RATE, seed + 4) * amp };
}

/** from에서 to까지의 흔들린 점들. 양 끝을 넣는다. */
export function wobbledLine(from: Point, to: Point, frame: number, amp = WOBBLE): Point[] {
  const steps = Math.max(2, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / GAP));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    return nudge({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }, frame, amp);
  });
}

/** 가운데 (0, 0)에서 반지름 radius의 흔들린 호 */
export function wobbledArc(
  radius: number,
  from: number,
  to: number,
  frame: number,
  amp = WOBBLE,
): Point[] {
  const steps = Math.max(2, Math.ceil((Math.abs(to - from) * radius) / GAP));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / steps;
    return nudge({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }, frame, amp);
  });
}

/** 점들을 지금 경로에 닫힌 면으로 더한다. */
export function tracePolygon(pen: Pen, points: readonly Point[]): void {
  // 반지름이 수가 아니면 점이 없다. 캔버스처럼 조용히 넘긴다.
  if (points.length === 0) return;
  pen.moveTo(points[0].x, points[0].y);
  for (const { x, y } of points) pen.lineTo(x, y);
  pen.closePath();
}

/** 필압이 있는 획 하나를 지금 경로에 더한다. 칠은 부르는 쪽이 한 번에 한다. */
export function traceStroke(pen: Pen, points: readonly Point[], width: number): void {
  if (points.length === 0) return;
  traceRibbon(pen, penSpots(points, { tail: width, head: width }));
}

/** 끊긴 원: dash만큼 긋고 gap만큼 쉬는 획들을 지금 경로에 더한다. gap이 0이면 닫힌 원이다. */
export function traceRing(
  pen: Pen,
  radius: number,
  { dash, gap, width, frame }: { dash: number; gap: number; width: number; frame: number },
  amp = WOBBLE,
): void {
  if (gap <= 0) {
    // 끝을 조금 겹쳐 이음매가 파이지 않게 한다.
    traceStroke(pen, wobbledArc(radius, 0, TURN + GAP / radius, frame, amp), width);
    return;
  }
  const count = Math.max(1, Math.round((TURN * radius) / (dash + gap)));
  const step = TURN / count;
  for (let index = 0; index < count; index += 1) {
    const from = index * step;
    const to = from + step * (dash / (dash + gap));
    traceStroke(pen, wobbledArc(radius, from, to, frame, amp), width);
  }
}
