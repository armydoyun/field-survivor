/** 도구 '풀'의 자국: 딱풀을 문질러 바른 모습. 옅은 띠 · 끊기며 남은 마른 붓결 · 가장자리 밖의 부스러기. */
import type { Point } from '../sim/types.ts';
import { grain } from './grain.ts';
import { tracePolygon, traceStroke } from './pen-shapes.ts';
import { ripple } from './pen-stroke.ts';
import type { Scene } from './scene.ts';
import { TURN } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { anchorsOf, beside, glueCrumbs, streakRuns } from './trail-anchors.ts';

/** 띠의 반폭(px)과 그 완만한 흔들림 */
const HALF = 9;
const SWAY = 2.4;
/** 마른 붓결: 선에서 옆으로 비킨 거리. 세 번째마다 하나는 굵다. */
const STREAKS = [-7.5, -4.2, 4, 7];

function band(pen: Pen, points: readonly Point[]): void {
  const anchors = anchorsOf(points);
  const edge = (side: number) =>
    beside(anchors, ({ x, y }) => side * (HALF + ripple(x, y, 0.055, side * 2) * SWAY));
  pen.beginPath();
  tracePolygon(pen, [...edge(1), ...edge(-1).reverse()]);
  pen.fill();
}

function streaks(pen: Pen, points: readonly Point[]): void {
  pen.beginPath();
  STREAKS.forEach((off, k) => {
    for (const run of streakRuns(points, off, k)) traceStroke(pen, run, k % 3 ? 1.5 : 2.2);
  });
  pen.fill();
}

function crumbs(pen: Pen, points: readonly Point[]): void {
  pen.beginPath();
  for (const { x, y, radius, tilt } of glueCrumbs(points)) {
    const long = radius * 1.5;
    pen.moveTo(x + Math.cos(tilt) * long, y + Math.sin(tilt) * long);
    pen.ellipse(x, y, long, radius, tilt, 0, TURN);
  }
  pen.fill();
}

/** 닿은 적이 느려진다는 표시다. */
export function drawGlue(scene: Scene, points: readonly Point[]): void {
  if (scene.state.mods.inkSlow >= 0 || points.length < 2) return;
  const { pen, ink } = scene;
  pen.globalAlpha = 0.5;
  pen.fillStyle = grain(pen, ink.soft, 0.55);
  band(pen, points);
  pen.globalAlpha = 0.85;
  pen.fillStyle = grain(pen, ink.soft, 0.34);
  streaks(pen, points);
  pen.globalAlpha = 0.8;
  pen.fillStyle = ink.soft;
  crumbs(pen, points);
  pen.globalAlpha = 1;
}
