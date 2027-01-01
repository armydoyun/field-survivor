/** 개구쟁이의 소품: 뻗친 머리와 볼의 반창고. */
import { grain } from '../grain.ts';
import { patch, stroke } from './strokes.ts';
import type { Look, Spot } from './strokes.ts';

const PLASTER = '#ecca98';
const PAD = '#b98a55';

/** 정수리에서 뻗친 세 가닥 */
const TUFTS: readonly (readonly Spot[])[] = [
  [
    [-2.4, -8.8],
    [-3, -12.2],
    [-5.4, -14.2],
    [-9.2, -14.8],
  ],
  [
    [-0.2, -9],
    [-1, -12.8],
    [0.2, -16.2],
    [2.6, -18.6],
  ],
  [
    [1.4, -8.6],
    [4.2, -12.2],
    [7.2, -13.8],
    [10, -12.8],
  ],
];

export const paintPrankster: Look = (pen, frame) => {
  for (const tuft of TUFTS) stroke(pen, tuft, frame, 2.1);
  pen.save();
  pen.translate(-7, 4.4);
  pen.rotate(-0.66);
  patch(
    pen,
    [
      [-5.6, -2.3],
      [5.6, -2.3],
      [5.6, 2.3],
      [-5.6, 2.3],
    ],
    PLASTER,
    frame,
    1.4,
  );
  pen.fillStyle = grain(pen, PAD, 0.18);
  for (const x of [-2.2, 1]) pen.fillRect(x + (frame - 1) * 0.15, -0.9, 1.8, 1.8);
  pen.restore();
};
