/** 교정자의 소품: 초록 챙모자. */
import { COLOR } from '../palette.ts';
import { patch } from './strokes.ts';
import type { Look } from './strokes.ts';

const VISOR = '#63a97a';

export const paintProofreader: Look = (pen, frame) => {
  // 흰 머리 부분
  patch(
    pen,
    [
      [-10.6, -8.6],
      [-8.6, -13.8],
      [-5.2, -15.5],
      [-0.9, -16.4],
      [5.6, -15.5],
      [8.6, -13.2],
      [10, -8.6],
    ],
    COLOR.paperBright,
    frame,
    1.8,
  );
  // 초록 챙
  patch(
    pen,
    [
      [-13.4, -8.7],
      [12.6, -8.7],
      [11.2, -6.5],
      [8.4, -4.9],
      [2.8, -3.8],
      [-5.2, -3.8],
      [-10.3, -5],
      [-12.5, -6.6],
    ],
    VISOR,
    frame,
    1.7,
  );
};
