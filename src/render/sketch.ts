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
  pen.beginPath();
  const first = ring[0];
  const last = ring[steps - 1];
  pen.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  ring.forEach((point, index) => {
    const next = ring[(index + 1) % steps];
    pen.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  });
  pen.closePath();
}

/** 반지름이 번갈아 바뀌는 뾰족한 다각형(구겨진 종이, 폭발, 별) */
export function spikes(
  pen: Pen,
  radius: number,
  inner: number,
  tips: number,
  seed: number,
  rough = 0,
): void {
  pen.beginPath();
  for (let index = 0; index < tips * 2; index += 1) {
    const reach = (index % 2 === 0 ? radius : radius * inner) * (1 + jitter(seed + index) * rough);
    const angle = (index / (tips * 2)) * TURN - Math.PI / 2;
    pen.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  pen.closePath();
}

export function disc(pen: Pen, x: number, y: number, radius: number): void {
  pen.beginPath();
  pen.arc(x, y, radius, 0, TURN);
}

export function star(pen: Pen, radius: number): void {
  spikes(pen, radius, 0.5, 5, 0);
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

/** at에서 펼친 부채꼴 */
export function fanPath(
  pen: Pen,
  at: Point,
  { angle, half, radius }: { angle: number; half: number; radius: number },
  scale = 1,
): void {
  pen.beginPath();
  pen.moveTo(at.x, at.y);
  pen.arc(at.x, at.y, radius * scale, angle - half, angle + half);
  pen.closePath();
}
