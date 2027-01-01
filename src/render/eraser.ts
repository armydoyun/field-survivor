/** 올가미 연출의 지우개와 문지른 자국. */
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import type { Ink } from './ink.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { line, polygonPath } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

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
  polygonPath(pen, box.points);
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
  pen.restore();
}

/** 지우개 한 개. (0, 0)이 한가운데다. */
function paintEraser(pen: Pen, ink: Ink): void {
  pen.lineWidth = 2;
  pen.strokeStyle = COLOR.ink;
  pen.fillStyle = COLOR.paperBright;
  pen.beginPath();
  pen.roundRect(-24, -14, 48, 28, 5);
  pen.fill();
  pen.stroke();
  pen.fillStyle = ink.main;
  pen.beginPath();
  pen.rect(-4, -14, 28, 28);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = ink.soft;
  line(pen, 2, -8, 18, -8);
  line(pen, 2, -2, 14, -2);
}

export function drawEraser(scene: Scene, box: Box & { ink: Ink }, ratio: number): void {
  const { pen, sprites } = scene;
  const at = eraserAt(box, ratio);
  // 큰 고리에는 큰 지우개
  const size = Math.min(1.7, Math.max(0.9, (box.right - box.left) / 200));
  const frame = boilFrame(scene);
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(-0.5);
  pen.scale(size, size);
  stamp(pen, sprites, {
    key: `eraser:${box.ink.main}`,
    size: 60,
    bend: bendOf(20),
    boil: { frame, reach: 24 },
    paint: (brush) => paintEraser(brush, box.ink),
  });
  pen.restore();
}
