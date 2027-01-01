/** 서기의 소품: 귀에 꽂은 연필. */
import { COLOR } from '../palette.ts';
import { patch } from './strokes.ts';
import type { Look } from './strokes.ts';

const BODY = '#f2cf57';
const ERASER = '#f3b6c4';

export const paintClerk: Look = (pen, frame) => {
  pen.save();
  pen.translate(5, -11);
  pen.rotate(-0.42);
  patch(
    pen,
    [
      [-9, -2.6],
      [6, -2.6],
      [6, 2.6],
      [-9, 2.6],
    ],
    BODY,
    frame,
  );
  patch(
    pen,
    [
      [6, -2.6],
      [12.5, 0],
      [6, 2.6],
    ],
    COLOR.wood,
    frame,
  );
  patch(
    pen,
    [
      [-12.5, -2.6],
      [-9, -2.6],
      [-9, 2.6],
      [-12.5, 2.6],
    ],
    ERASER,
    frame,
  );
  pen.restore();
};
