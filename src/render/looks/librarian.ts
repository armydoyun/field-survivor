/** 사서의 소품: 둥근 안경. */
import { COLOR } from '../palette.ts';
import { traceStroke, wobbledArc } from '../pen-shapes.ts';
import { TURN, disc } from '../sketch.ts';
import type { Pen } from '../sketch.ts';
import { stroke } from './strokes.ts';
import type { Look } from './strokes.ts';

const GLASS = 'rgba(255, 253, 248, 0.45)';
const RADIUS = 5;
const CENTERS = [-5.4, 6.2] as const;
const HEIGHT = -0.5;

/** 알 하나: 옅은 흰 칠과 둥근 테. 밑의 몸과 눈이 비친다. */
function lens(pen: Pen, x: number, frame: number): void {
  pen.save();
  pen.translate(x, HEIGHT);
  pen.fillStyle = GLASS;
  disc(pen, 0, 0, RADIUS);
  pen.fill();
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  traceStroke(pen, wobbledArc(RADIUS, 0, TURN + 0.3, frame, 0.3, 3), 1.7);
  pen.fill();
  pen.restore();
}

export const paintLibrarian: Look = (pen, frame) => {
  const [left, right] = CENTERS;
  for (const x of CENTERS) lens(pen, x, frame);
  // 코걸이와 두 다리
  stroke(
    pen,
    [
      [left + RADIUS - 0.4, HEIGHT - 1],
      [right - RADIUS + 0.4, HEIGHT - 1],
    ],
    frame,
    1.5,
  );
  stroke(
    pen,
    [
      [left - RADIUS, HEIGHT - 0.5],
      [left - RADIUS - 3.4, HEIGHT - 2.8],
    ],
    frame,
    1.5,
  );
  stroke(
    pen,
    [
      [right + RADIUS, HEIGHT - 0.5],
      [right + RADIUS + 3.2, HEIGHT - 2.8],
    ],
    frame,
    1.5,
  );
};
