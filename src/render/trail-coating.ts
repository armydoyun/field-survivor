/** 내 선에 덧입는 것: 형광펜 완성형 '굵은 마커'의 띠와 도구 '풀'의 끈끈한 자국. */
import type { Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { tracePolygon } from './pen-shapes.ts';
import { ripple } from './pen-stroke.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';
import { anchorsOf, dryRuns, glueDrops } from './trail-anchors.ts';
import type { Anchor } from './trail-anchors.ts';

// 자리는 trail-anchors.ts가 정한다. 흔들림도 좌표로만 정해 남은 선의 자국은 움직이지 않는다.

/** 길 옆으로 reach만큼 비킨 가장자리 */
function beside(anchors: readonly Anchor[], reach: (anchor: Anchor) => number): Point[] {
  return anchors.map((anchor) => {
    const off = reach(anchor);
    return { x: anchor.x + anchor.nx * off, y: anchor.y + anchor.ny * off };
  });
}

/** 가장자리 한 줄. 흔들림은 점에 이미 있어 가벼운 선으로 긋는다. */
function edgeLine(pen: Pen, points: readonly Point[], width: number): void {
  pen.lineWidth = width;
  pen.beginPath();
  for (const { x, y } of points) pen.lineTo(x, y);
  pen.stroke();
}

/** 마른 줄: 띠 안에서 드문드문 가늘게 비는 자리. 지금 경로에 더해 짝홀 칠로 뚫는다. */
function dryLines(pen: Pen, points: readonly Point[]): void {
  for (const side of [-4.5, 0.5, 5]) {
    for (const run of dryRuns(points, side)) {
      tracePolygon(pen, [...run, ...run.map(({ x, y }) => ({ x: x + 0.4, y: y + 1.1 })).reverse()]);
    }
  }
}

/** 납작한 촉으로 칠한 띠: 진한 가장자리와 마른 줄 */
export function drawMarkerGlow(scene: Scene, points: readonly Point[]): void {
  const marker = scene.state.weapons.find((slot) => slot.id === 'marker');
  if (marker?.evolution !== 'A') return;
  if (points.length < 2) return;
  const anchors = anchorsOf(points);
  const { pen } = scene;
  const edge = (side: number) =>
    beside(anchors, ({ x, y }) => side * 9 + ripple(x, y, 0.2, side) * 0.9);
  const [left, right] = [edge(1), edge(-1)];
  pen.beginPath();
  tracePolygon(pen, [...left, ...right.toReversed()]);
  dryLines(pen, points);
  pen.globalAlpha = 0.6;
  // 넓은 면에는 결 무늬를 쓰지 않는다(비싸다). 마른 줄이 결을 대신한다.
  pen.fillStyle = COLOR.highlight;
  pen.fill('evenodd');
  pen.globalAlpha = 0.85;
  pen.strokeStyle = pen.fillStyle;
  edgeLine(pen, left, 2);
  edgeLine(pen, right, 1.6);
  pen.globalAlpha = 1;
}

/** 방울: 길의 드문 자리에 옆으로 튄 점 */
function drops(pen: Pen, points: readonly Point[]): void {
  for (const { x, y, radius } of glueDrops(points)) {
    pen.moveTo(x + radius, y);
    pen.arc(x, y, radius, 0, Math.PI * 2);
  }
}

/** 끈끈하게 번진 풀 자국: 울퉁불퉁한 두 가장자리와 방울. 닿은 적이 느려진다는 표시다. */
export function drawGlue(scene: Scene, points: readonly Point[]): void {
  if (scene.state.mods.inkSlow >= 0) return;
  if (points.length < 2) return;
  const anchors = anchorsOf(points);
  const { pen } = scene;
  const edge = (side: number) =>
    beside(anchors, ({ x, y }) => side * (6.4 + ripple(x, y, 0.14, side * 2) * 2.4));
  const [left, right] = [edge(1), edge(-1)];
  pen.beginPath();
  tracePolygon(pen, [...left, ...right.toReversed()]);
  pen.globalAlpha = 0.3;
  pen.fillStyle = scene.ink.soft;
  pen.fill();
  pen.globalAlpha = 0.8;
  pen.strokeStyle = pen.fillStyle;
  edgeLine(pen, left, 1.4);
  edgeLine(pen, right, 1.1);
  pen.beginPath();
  drops(pen, points);
  pen.fill();
  pen.globalAlpha = 1;
}
