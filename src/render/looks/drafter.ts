/** 제도사의 소품: 머리에 얹은 삼각자. */
import { COLOR } from '../palette.ts';
import { patch, stroke } from './strokes.ts';
import type { Look } from './strokes.ts';

const PLASTIC = '#a9d8e6';

export const paintDrafter: Look = (pen, frame) => {
  pen.save();
  pen.translate(-1, -11);
  pen.rotate(-0.06);
  patch(
    pen,
    [
      [-12, 2],
      [13, 2],
      [-12, -15],
    ],
    PLASTIC,
    frame,
    1.9,
  );
  // 가운데 구멍
  patch(
    pen,
    [
      [-8.5, -1.5],
      [2, -1.5],
      [-8.5, -8.5],
    ],
    COLOR.paperBright,
    frame,
    1.3,
  );
  for (const x of [-6, -1, 4]) {
    stroke(
      pen,
      [
        [x, 2],
        [x, -0.4],
      ],
      frame,
      1.1,
    );
  }
  pen.restore();
};
