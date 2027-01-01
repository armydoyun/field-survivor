/** 줄자의 그림: 낭창하게 휘며 뻗는 노란 띠와 끝의 쇠고리. 모양이 계속 바뀌어 획으로 바로 그린다. */
import type { Point } from '../sim/types.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, traceRing, traceStroke, wobbledArc, wobbledLine } from './pen-shapes.ts';
import { penSpots, strokeFlecks } from './pen-stroke.ts';
import { TURN, jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 띠의 너비(테 포함)와 테의 굵기 */
const WIDTH = 13;
const EDGE = 1.5;
/** 띠를 잘게 나누는 수 */
const STEPS = 20;
/** 눈금의 간격 수 */
const MARKS = 16;
/** 노란 면에 겹쳐 칠하는 짙은 노랑 */
const SHADE = '#c99a12';

/** 휜 띠의 가운데 선. side만큼 옆으로 옮긴다. */
function along(mid: Point, length: number, side: number): Point[] {
  return Array.from({ length: STEPS + 1 }, (_, index) => {
    const t = index / STEPS;
    const x = 10 * (1 - t) ** 2 + 2 * mid.x * t * (1 - t) + length * t * t;
    const y = 2 * mid.y * t * (1 - t);
    const dx = 2 * (mid.x - 10) * (1 - t) + 2 * (length - mid.x) * t;
    const dy = 2 * mid.y * (1 - 2 * t);
    const norm = Math.hypot(dx, dy) || 1;
    return { x: x - (dy / norm) * side, y: y + (dx / norm) * side };
  });
}

/** 잘게 나눈 토막마다 흔들어 이어 붙인다. */
function wobbledBand(line: readonly Point[], frame: number): Point[] {
  return line.slice(1).flatMap((to, index) => wobbledLine(line[index], to, frame).slice(1));
}

/** 칠하고 펜으로 두른 면 */
function plate(pen: Pen, points: readonly Point[], color: string): void {
  pen.fillStyle = color;
  pen.beginPath();
  tracePolygon(pen, points);
  pen.fill();
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  traceStroke(pen, [...points, points[0], points[1]], EDGE);
  pen.fill();
}

/** 색연필로 칠한 결. 지금 경로(노란 면) 안에만 긋는다. */
function shade(pen: Pen, length: number): void {
  pen.save();
  pen.clip();
  pen.fillStyle = grain(pen, SHADE, 0.4);
  pen.globalAlpha *= 0.55;
  pen.beginPath();
  for (let index = 0, x = 12; x < length; index += 1, x += 4.5) {
    const stroke = [
      { x: x + jitter(index) * 2, y: -14 + jitter(index + 3) * 2 },
      { x: x - 4, y: 0 },
      { x: x - 8 + jitter(index + 9), y: 14 },
    ];
    traceStroke(pen, stroke, 1.1);
  }
  pen.fill();
  pen.restore();
}

/** 덜 묻은 낱알 */
function flecks(pen: Pen, points: readonly Point[]): void {
  pen.strokeStyle = COLOR.paper;
  pen.lineWidth = 0.8;
  strokeFlecks(pen, penSpots(points, { tail: EDGE, head: EDGE }));
}

export function drawTape(
  pen: Pen,
  { radius, ratio, frame }: { radius: number; ratio: number; frame: number },
): void {
  const length = radius * Math.min(1, 0.35 + ratio);
  const bend = (1 - ratio) * 0.5;
  const mid = { x: Math.cos(-bend) * length * 0.55, y: Math.sin(-bend) * length * 0.55 };
  const rim = (WIDTH - EDGE) / 2;
  const edges = [-rim, rim].map((side) => wobbledBand(along(mid, length, side), frame));
  // 테의 색이 밑에 깔리고 노란 면이 덮는다. 옅어질 때 테가 비쳐 색이 가라앉는다.
  for (const [half, color] of [
    [WIDTH / 2, COLOR.ink],
    [WIDTH / 2 - EDGE, COLOR.highlight],
  ] as const) {
    const [left, right] = [-half, half].map((side) => wobbledBand(along(mid, length, side), frame));
    pen.fillStyle = grain(pen, color, color === COLOR.ink ? 0.26 : 0.16);
    pen.beginPath();
    tracePolygon(pen, [...left, ...right.toReversed()]);
    pen.fill();
    if (color === COLOR.highlight) shade(pen, length);
  }
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  for (const edge of edges) traceStroke(pen, edge, EDGE);
  const center = along(mid, length, 0);
  for (let step = 1; step < MARKS; step += 1) {
    const at = (step / MARKS) * STEPS;
    const [a, b] = [center[Math.floor(at)], center[Math.floor(at) + 1]];
    const t = at - Math.floor(at);
    const [x, y] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
    traceStroke(pen, wobbledLine({ x, y: y - 5 }, { x, y }, frame), 1.2);
  }
  pen.fill();
  for (const edge of edges) flecks(pen, edge);
  const corners = [
    { x: length - 3, y: -9 },
    { x: length + 3, y: -9 },
    { x: length + 3, y: 9 },
    { x: length - 3, y: 9 },
  ];
  const hook = corners.flatMap((from, index) =>
    wobbledLine(from, corners[(index + 1) % 4], frame).slice(1),
  );
  plate(pen, hook, COLOR.steel);
  pen.save();
  pen.translate(10, 0);
  plate(pen, wobbledArc(7, 0, TURN, frame, 0.6).slice(1), COLOR.mine);
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  traceRing(pen, 7, { dash: 0, gap: 0, width: EDGE, frame }, 0.6);
  pen.fill();
  pen.restore();
}
