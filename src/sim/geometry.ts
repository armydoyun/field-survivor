/** 거리 · 다각형 · 각도 계산. */
import type { Point } from './types.ts';

export function distance(a: Point, b: Point): number {
  // 가장 자주 불린다. Math.hypot은 넘침까지 막느라 몇 배 느리다.
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** 두 점 사이를 ratio(0 ~ 1)만큼 간 자리 */
export function mix(a: Point, b: Point, ratio: number): Point {
  return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
}

/** 선분 ab에서 p와 가장 가까운 점 */
export function closestOnSegment(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const squared = dx * dx + dy * dy;
  if (squared === 0) return { x: a.x, y: a.y };
  const ratio = ((p.x - a.x) * dx + (p.y - a.y) * dy) / squared;
  return mix(a, b, Math.min(1, Math.max(0, ratio)));
}

/** 다각형의 넓이. 마지막 점과 첫 점은 이어진 것으로 본다. */
export function polygonArea(points: readonly Point[]): number {
  let doubled = 0;
  let previous = points[points.length - 1];
  for (const point of points) {
    doubled += previous.x * point.y - point.x * previous.y;
    previous = point;
  }
  return Math.abs(doubled) / 2;
}

/** 삼각형의 무게 중심은 세 꼭짓점의 평균이다. */
const CORNERS = 3;
/** 원의 둘레²÷넓이 */
const CIRCLE = Math.PI * 2 * 2;

/** 넓이 중심. 넓이가 없는 다각형에는 쓰지 않는다. */
export function centroid(points: readonly Point[]): Point {
  let doubled = 0;
  let x = 0;
  let y = 0;
  let previous = points[points.length - 1];
  for (const point of points) {
    const cross = previous.x * point.y - point.x * previous.y;
    doubled += cross;
    x += (previous.x + point.x) * cross;
    y += (previous.y + point.y) * cross;
    previous = point;
  }
  return { x: x / (CORNERS * doubled), y: y / (CORNERS * doubled) };
}

/** 닫힌 둘레의 길이 */
export function perimeter(points: readonly Point[]): number {
  let around = 0;
  let previous = points[points.length - 1];
  for (const point of points) {
    around += distance(previous, point);
    previous = point;
  }
  return around;
}

/** 닫힌 둘레를 step 간격의 점으로 */
export function resample(points: readonly Point[], step: number): Point[] {
  const spots: Point[] = [];
  // 다음 점까지 남은 길이
  let due = 0;
  let from = points[points.length - 1];
  for (const to of points) {
    const length = distance(from, to);
    for (; due < length; due += step) spots.push(mix(from, to, due / length));
    due -= length;
    from = to;
  }
  return spots;
}

/** 둥근 정도 4π×넓이/둘레². 원이 1이고, 찌그러질수록 0에 가깝다. */
export function roundness(points: readonly Point[]): number {
  const around = perimeter(points);
  return around > 0 ? (CIRCLE * polygonArea(points)) / (around * around) : 0;
}

/** 감긴 횟수로 판정한다. 선이 스스로 겹친 고리라도 둘러싸인 곳은 모두 안이다. */
export function isInside(p: Point, polygon: readonly Point[]): boolean {
  let winding = 0;
  let a = polygon[polygon.length - 1];
  for (const b of polygon) {
    const side = (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y);
    if (a.y <= p.y && b.y > p.y && side > 0) winding += 1;
    if (a.y > p.y && b.y <= p.y && side < 0) winding -= 1;
    a = b;
  }
  return winding !== 0;
}

/** 원이 다각형 안에 있거나 테두리에 닿는가 */
export function touchesPolygon(p: Point, radius: number, polygon: readonly Point[]): boolean {
  if (isInside(p, polygon)) return true;
  let a = polygon[polygon.length - 1];
  for (const b of polygon) {
    if (distance(p, closestOnSegment(p, a, b)) <= radius) return true;
    a = b;
  }
  return false;
}

/** 원 전체가 다각형 안에 있는가. 테두리를 넘으면 아니다. */
export function containsCircle(p: Point, radius: number, polygon: readonly Point[]): boolean {
  if (!isInside(p, polygon)) return false;
  let a = polygon[polygon.length - 1];
  for (const b of polygon) {
    if (distance(p, closestOnSegment(p, a, b)) < radius) return false;
    a = b;
  }
  return true;
}

/** 두 각도의 차이(0 ~ π) */
export function angleBetween(a: number, b: number): number {
  const turn = Math.PI * 2;
  const difference = Math.abs(a - b) % turn;
  return Math.min(difference, turn - difference);
}

/** 반지름 radius인 원 p가 apex에서 펼친 부채꼴에 닿는가. half는 직각보다 작다. */
export function touchesFan(
  p: Point,
  radius: number,
  apex: Point,
  fan: { angle: number; half: number; radius: number },
): boolean {
  const gap = distance(p, apex);
  if (gap > fan.radius + radius) return false;
  if (angleBetween(Math.atan2(p.y - apex.y, p.x - apex.x), fan.angle) <= fan.half) return true;
  return [fan.angle - fan.half, fan.angle + fan.half].some((angle) => {
    const x = apex.x + Math.cos(angle) * fan.radius;
    const y = apex.y + Math.sin(angle) * fan.radius;
    return distance(p, closestOnSegment(p, apex, { x, y })) <= radius;
  });
}
