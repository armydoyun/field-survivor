/** 바로 그리는 도형의 펜 결: 살짝 흔들린 윤곽과 필압이 있는 획. 구워 둘 수 없는 무기 이펙트가 쓴다. */
import type { Point } from '../sim/types.ts';
import { penSpots, pressureAt, ripple, traceRibbon } from './pen-stroke.ts';
import type { Spot } from './pen-stroke.ts';
import { TURN, jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 화면의 붓이거나 보관할 경로 */
type Trace = Pick<Pen, 'moveTo' | 'lineTo' | 'closePath'>;

/** 윤곽이 흔들리는 폭(px) */
const WOBBLE = 0.8;
/** 윤곽의 점 사이(px) */
const GAP = 9;
/** 물결의 촘촘함 */
const RATE = 0.09;
/** 두 번 돌린 점선: [반지름의 어긋남, 굵기, 돌린 각] */
const SKETCH_PASSES = [
  [0, 1.4, 0],
  [1.3, 0.8, 0.07],
] as const;
/** 그 점선 한 토막과 틈을 더한 길이(px) */
const SKETCH_PERIOD = 13;

/** 장(frame)마다 다른 자리로 살짝 옮긴 점. 같은 장이면 언제나 같다. */
function nudge({ x, y }: Point, frame: number, amp: number): Point {
  const seed = frame * 2.1;
  return { x: x + ripple(x, y, RATE, seed) * amp, y: y + ripple(y, x, RATE, seed + 4) * amp };
}

/** from에서 to까지의 흔들린 점들. 양 끝을 넣는다. */
export function wobbledLine(
  from: Point,
  to: Point,
  frame: number,
  amp = WOBBLE,
  gap = GAP,
): Point[] {
  const steps = Math.max(2, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / gap));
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
  gap = GAP,
): Point[] {
  const steps = Math.max(2, Math.ceil((Math.abs(to - from) * radius) / gap));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / steps;
    return nudge({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }, frame, amp);
  });
}

/** 점들을 지금 경로에 닫힌 면으로 더한다. */
export function tracePolygon(pen: Trace, points: readonly Point[]): void {
  // 반지름이 수가 아니면 점이 없다. 캔버스처럼 조용히 넘긴다.
  if (points.length === 0) return;
  pen.moveTo(points[0].x, points[0].y);
  for (const { x, y } of points) pen.lineTo(x, y);
  pen.closePath();
}

/** 필압이 있는 획 하나를 지금 경로에 더한다. 칠은 부르는 쪽이 한 번에 한다. */
export function traceStroke(pen: Trace, points: readonly Point[], width: number): void {
  if (points.length === 0) return;
  traceRibbon(pen, penSpots(points, { tail: width, head: width }));
}

/**
 * 점선: 길을 따라 dash만큼 긋고 gap만큼 쉰다. 획 하나는 네모 하나라 수백 개여도 싸고,
 * 자리마다 굵기가 달라 필압처럼 보인다.
 */
export function traceDashes(
  pen: Trace,
  points: readonly Point[],
  { width, dash, gap, phase = 0 }: { width: number; dash: number; gap: number; phase?: number },
): void {
  let done = 0;
  for (let index = 1; index < points.length; index += 1) {
    const [a, b] = [points[index - 1], points[index]];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length === 0) continue;
    const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
    const period = dash + gap;
    // 토막을 넘는 획은 두 네모로 나뉜다.
    // phase(px)만큼 길을 따라 옮긴다.
    const start = -((((done - phase) % period) + period) % period);
    for (let at = start; at < length; at += period) {
      const [from, to] = [Math.max(0, at), Math.min(length, at + dash)];
      if (to <= from) continue;
      const head = (width / 2) * pressureAt(a.x + ux * from, a.y + uy * from);
      const tail = (width / 2) * pressureAt(a.x + ux * to, a.y + uy * to);
      pen.moveTo(a.x + ux * from - uy * head, a.y + uy * from + ux * head);
      pen.lineTo(a.x + ux * to - uy * tail, a.y + uy * to + ux * tail);
      pen.lineTo(a.x + ux * to + uy * tail, a.y + uy * to - ux * tail);
      pen.lineTo(a.x + ux * from + uy * head, a.y + uy * from - ux * head);
      pen.closePath();
    }
    done += length;
  }
}

/** 끊긴 원: dash만큼 긋고 gap만큼 쉬는 획들을 지금 경로에 더한다. gap이 0이면 닫힌 원이다. */
export function traceRing(
  pen: Trace,
  radius: number,
  {
    dash,
    gap,
    width,
    frame,
    phase = 0,
  }: { dash: number; gap: number; width: number; frame: number; phase?: number },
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
    // phase(px)만큼 둘레를 따라 옮긴다.
    const from = index * step + phase / radius;
    const to = from + step * (dash / (dash + gap));
    traceStroke(pen, wobbledArc(radius, from, to, frame, amp), width);
  }
}

/** 길을 따라 step(px)쯤의 간격으로 고른 자리들. 자리마다 길의 옆 방향(nx, ny)이 있다. */
export function spacedSpots(points: readonly Point[], step: number): Spot[] {
  if (points.length < 2) return [];
  const spots = penSpots(points, { tail: 1, head: 1 });
  let last = spots[0];
  const kept = [last];
  for (const spot of spots) {
    if (Math.hypot(spot.x - last.x, spot.y - last.y) >= step) kept.push((last = spot));
  }
  return kept;
}

/** 손으로 두 번 돌려 그은 점선 원: 굵은 토막에 살짝 어긋난 가는 토막이 겹친다. */
export function traceSketchRing(pen: Trace, radius: number, frame: number): void {
  for (const [off, width, turn] of SKETCH_PASSES) {
    const count = Math.max(1, Math.round((TURN * radius) / SKETCH_PERIOD));
    const step = TURN / count;
    for (let index = 0; index < count; index += 1) {
      const from = (index + jitter(index + off) * 0.15) * step + turn;
      const to = from + step * (0.52 + 0.18 * jitter(index * 3 + off));
      const reach = radius + off + jitter(index * 7 + off) * 0.7;
      traceStroke(pen, wobbledArc(reach, from, to, frame, 0.5, 4), width);
    }
  }
}
