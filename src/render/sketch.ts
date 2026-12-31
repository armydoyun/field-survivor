/** 손그림 선 · 원 · 다각형 도구. 모든 그림이 쓴다. */
import type { Point } from '../sim/types.ts';

export type Pen = CanvasRenderingContext2D;

export const TURN = Math.PI * 2;

/** 같은 씨앗이면 언제나 같은 떨림(-1 ~ 1). 규칙의 난수와는 관계없다. */
export function jitter(seed: number): number {
  const wave = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (wave - Math.floor(wave)) * 2 - 1;
}

/** 점들을 부드럽게 잇는다. 꺾이는 자리가 손으로 그은 것처럼 조금 둥글어진다. */
export function smoothPath(pen: Pen, points: readonly Point[]): void {
  if (points.length === 0) return;
  pen.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index];
    const next = points[index + 1];
    pen.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  }
  const last = points[points.length - 1];
  pen.lineTo(last.x, last.y);
}

export function polygonPath(pen: Pen, points: readonly Point[]): void {
  pen.beginPath();
  for (const point of points) pen.lineTo(point.x, point.y);
  pen.closePath();
}

/** 닫힌 고리를 부드럽게 잇는다. 점은 지나지 않고 그 곁을 둥글게 돈다. */
export function closedPath(pen: Pen, ring: readonly Point[]): void {
  pen.beginPath();
  if (ring.length === 0) return;
  const first = ring[0];
  const last = ring[ring.length - 1];
  pen.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  ring.forEach((point, index) => {
    const next = ring[(index + 1) % ring.length];
    pen.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  });
  pen.closePath();
}

/** 닫힌 고리의 점을 gap(px)쯤의 고른 간격으로 솎는다. 잔 떨림이 사라진다. */
export function thinRing(points: readonly Point[], gap: number): Point[] {
  const sides = points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.hypot(next.x - point.x, next.y - point.y);
  });
  const around = sides.reduce((sum, side) => sum + side, 0);
  if (around === 0) return [...points];
  const count = Math.max(12, Math.round(around / gap));
  const ring: Point[] = [];
  let side = 0;
  let passed = 0;
  for (let index = 0; index < count; index += 1) {
    const goal = (index / count) * around;
    while (side < sides.length - 1 && passed + sides[side] <= goal) {
      passed += sides[side];
      side += 1;
    }
    const from = points[side];
    const to = points[(side + 1) % points.length];
    const part = sides[side] > 0 ? (goal - passed) / sides[side] : 0;
    ring.push({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part });
  }
  return ring;
}

/** 고리를 한 바퀴에 두세 번만 천천히 어긋나게 한다(reach px 이하). 덧그은 획에 쓴다. */
export function driftRing(ring: readonly Point[], reach: number, seed: number): Point[] {
  const each = reach / Math.SQRT2;
  return ring.map((point, index) => {
    const turn = (index / ring.length) * TURN;
    return {
      x: point.x + Math.sin(turn * 3 + seed) * each,
      y: point.y + Math.cos(turn * 2 + seed) * each,
    };
  });
}

/** 살짝 찌그러진 원 */
export function wobblyCircle(
  pen: Pen,
  radius: number,
  rough: number,
  seed: number,
  steps = 12,
): void {
  const ring = Array.from({ length: steps }, (_, index) => {
    const angle = (index / steps) * TURN;
    const reach = radius * (1 + jitter(seed + index) * rough);
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
  });
  closedPath(pen, ring);
}

export function disc(pen: Pen, x: number, y: number, radius: number): void {
  pen.beginPath();
  pen.arc(x, y, radius, 0, TURN);
}

/** 모서리를 둥글린 작은 별 */
export function star(pen: Pen, radius: number): void {
  const corner = (index: number): Point => {
    const reach = index % 2 === 0 ? radius : radius * 0.55;
    const angle = (index / 10) * TURN - Math.PI / 2;
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
  };
  const [tip, dent] = [corner(0), corner(1)];
  pen.beginPath();
  pen.moveTo((tip.x + dent.x) / 2, (tip.y + dent.y) / 2);
  for (let index = 1; index <= 10; index += 1) {
    const at = corner(index);
    const next = corner(index + 1);
    pen.arcTo(at.x, at.y, next.x, next.y, radius * 0.14);
  }
  pen.closePath();
}

export function line(pen: Pen, x1: number, y1: number, x2: number, y2: number): void {
  pen.beginPath();
  pen.moveTo(x1, y1);
  pen.lineTo(x2, y2);
  pen.stroke();
}

/** (x, y)에서 angle 쪽으로 뻗은 띠의 윤곽 */
export function bandPath(pen: Pen, at: Point, angle: number, length: number, width: number): void {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const [nx, ny] = [(-uy * width) / 2, (ux * width) / 2];
  pen.beginPath();
  pen.moveTo(at.x + nx, at.y + ny);
  pen.lineTo(at.x + ux * length + nx, at.y + uy * length + ny);
  pen.lineTo(at.x + ux * length - nx, at.y + uy * length - ny);
  pen.lineTo(at.x - nx, at.y - ny);
  pen.closePath();
}
