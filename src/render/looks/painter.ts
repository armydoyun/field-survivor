/** 화가의 소품: 베레모와 볼에 묻은 물감. */
import { grain } from '../grain.ts';
import { COLOR } from '../palette.ts';
import { TURN } from '../sketch.ts';
import { patch, stroke } from './strokes.ts';
import type { Look } from './strokes.ts';

const FELT = '#3f7d74';
const CHEEK = '#ea8aa6';

export const paintPainter: Look = (pen, frame) => {
  patch(
    pen,
    [
      [-12.4, -6.8],
      [-12.8, -10.6],
      [-10.3, -13.8],
      [-5.9, -15.8],
      [1.3, -17.4],
      [6.4, -16.4],
      [8.8, -13.8],
      [9, -10.2],
      [2.8, -10.4],
      [-4.5, -9.4],
    ],
    FELT,
    frame,
    1.9,
  );
  // 꼭지
  stroke(
    pen,
    [
      [-1.6, -17],
      [-0.9, -20.2],
    ],
    frame,
    2.4,
    COLOR.ink,
  );
  pen.fillStyle = grain(pen, CHEEK, 0.18);
  pen.beginPath();
  // 장마다 조금 다르게
  pen.ellipse(-5.9, 3.6, 2.3 + (frame - 1) * 0.15, 1.7, 0.4 + (frame - 1) * 0.12, 0, TURN);
  pen.fill();
};
