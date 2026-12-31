/** 올가미 연출의 지우개와 문지른 자국. */
import type { Point } from '../sim/types.ts';
import type { Ink } from './ink.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { closedPath, line } from './sketch.ts';

/** 지우개가 오르내리는 횟수 */
const STROKES = 6;

export interface Box {
  points: Point[];
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** 지금 지우개가 있는 자리. 좌우로 나아가며 위아래로 오르내린다. */
export function eraserAt(box: Box, ratio: number): Point {
  const wave = ratio * STROKES;
  const down = Math.floor(wave) % 2 === 0;
  const part = wave - Math.floor(wave);
  return {
    x: box.left + (box.right - box.left) * ratio,
    y: box.top + (box.bottom - box.top) * (down ? part : 1 - part),
  };
}

/** 지우개가 지나간 자리는 새 종이가 된다. */
export function drawScrub(scene: Scene, box: Box, ratio: number): void {
  const { pen } = scene;
  const steps = Math.ceil(ratio * STROKES * 8);
  pen.save();
  closedPath(pen, box.points);
  pen.clip();
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = (box.right - box.left) / STROKES + 34;
  pen.lineCap = 'round';
  pen.beginPath();
  for (let index = 0; index <= steps; index += 1) {
    const point = eraserAt(box, Math.min(ratio, index / (STROKES * 8)));
    pen.lineTo(point.x, point.y);
  }
  pen.stroke();
  // 획이 꺾이는 가장자리에 남는 쐐기 모양 틈을 메운다.
  const behind = (box.right - box.left) * (ratio - 1 / STROKES);
  pen.fillStyle = COLOR.paperBright;
  if (behind > 0) pen.fillRect(box.left, box.top, behind, box.bottom - box.top);
  pen.restore();
}

export function drawEraser(scene: Scene, box: Box & { ink: Ink }, ratio: number): void {
  const { pen } = scene;
  const at = eraserAt(box, ratio);
  // 큰 고리에는 큰 지우개
  const size = Math.min(1.7, Math.max(0.9, (box.right - box.left) / 200));
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(-0.5);
  pen.scale(size, size);
  pen.lineWidth = 2;
  pen.strokeStyle = COLOR.ink;
  pen.fillStyle = COLOR.paperBright;
  pen.beginPath();
  pen.roundRect(-24, -14, 48, 28, 5);
  pen.fill();
  pen.stroke();
  pen.fillStyle = box.ink.main;
  pen.beginPath();
  pen.rect(-4, -14, 28, 28);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = box.ink.soft;
  line(pen, 2, -8, 18, -8);
  line(pen, 2, -2, 14, -2);
  pen.restore();
}
