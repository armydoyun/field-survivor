/** 빨간 펜의 위험: 원고지 줄의 밑줄과, 그려 나가는 동그라미. */
import { REDPEN } from '../data/bosses.ts';
import type { Hazard, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { traceDashes, traceStroke, wobbledArc, wobbledLine } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import { TURN, bandPath, disc } from './sketch.ts';

/** 원을 그리기 시작하는 곳(왼쪽 아래) */
const START = Math.PI * 0.72;

/** 밑줄이 그어진 순간: 옅은 바탕 위에 줄을 따라 굵게 한 획 */
export function drawUnderline(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  const { shape } = hazard;
  if (shape.type !== 'band') return;
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.3;
  pen.beginPath();
  bandPath(pen, at, shape.angle, shape.length, shape.width);
  pen.fill();
  pen.globalAlpha = 0.9;
  const end = { x: at.x + shape.length, y: at.y };
  pen.beginPath();
  traceStroke(pen, wobbledLine(at, end, boilFrame(scene, hazard.id)), shape.width * 0.3);
  pen.fill();
  pen.globalAlpha = 1;
}

/** 겨누는 동안은 옅은 점선, 그리는 동안은 지나온 만큼 실선과 펜 끝, 닫히면 온 원. 화나면 두 겹 */
export function drawRedCircle(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  const { shape } = hazard;
  if (shape.type !== 'circle') return;
  const passed = hazard.warnTotal - hazard.warn - REDPEN.aim;
  const part = hazard.warn > 0 ? Math.max(0, Math.min(1, passed / REDPEN.draw)) : 1;
  const frame = boilFrame(scene, hazard.id);
  const radii = [shape.radius];
  if (shape.radius > REDPEN.circleRadius) radii.push(REDPEN.circleRadius);
  pen.save();
  pen.translate(at.x, at.y);
  pen.fillStyle = COLOR.danger;
  for (const radius of radii) {
    // 안에 있는지 읽히게 바탕을 아주 옅게 깐다.
    if (radius === shape.radius) {
      pen.globalAlpha = 0.05 + 0.08 * part;
      pen.beginPath();
      disc(pen, 0, 0, radius);
      pen.fill();
    }
    if (part < 1) {
      pen.globalAlpha = 0.6;
      pen.beginPath();
      const rest = wobbledArc(radius, START + TURN * part, START + TURN, frame);
      traceDashes(pen, rest, { width: 2.5, dash: 10, gap: 9 });
      pen.fill();
    }
    if (part <= 0) continue;
    pen.globalAlpha = 0.95;
    const done = wobbledArc(radius, START, START + TURN * (part < 1 ? part : 1.02), frame);
    pen.beginPath();
    traceStroke(pen, done, 9);
    pen.fill();
    if (part >= 1) continue;
    const head = done[done.length - 1];
    pen.strokeStyle = COLOR.danger;
    pen.lineWidth = 3;
    pen.beginPath();
    disc(pen, head.x, head.y, 9);
    pen.stroke();
  }
  pen.globalAlpha = 1;
  pen.restore();
}
