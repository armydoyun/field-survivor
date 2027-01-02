/** 올가미의 아이콘: 조이는 고리와 완성 둘(소용돌이 · 잉크 튐). */
import type { LoopForm } from '../../sim/types.ts';
import { COLOR } from '../palette.ts';
import { circle, cord, solid, stroke } from './layers.ts';
import type { Drawing } from './layers.ts';

/** 둥근 고리와 안으로 당기는 짧은 획 */
export const LASSO_ICON: Drawing = [
  ...cord(
    'M-1 -11C8 -12 13 -6 12 2C11 10 5 12 -2 11C-9 10 -12 5 -11 -2C-10 -8 -7 -10 -1 -11Z',
    COLOR.mine,
    3.6,
  ),
  stroke('M-20 -6L-16 -4.5M18 -14L14.5 -11M21 7L16.5 6M-9 19L-7 15'),
];

export const LOOP_FORM_ICONS: Record<LoopForm, Drawing> = {
  swirl: [
    ...cord('M-16 8C-23 -5 -12 -18 3 -18C16 -18 21 -6 18 4C15 15 2 19 -7 14', COLOR.mine, 3.2),
    ...cord('M-9 4C-12 -5 -4 -11 4 -10C12 -8 13 2 7 7C3 10 -2 9 -4 6', COLOR.mine, 3.2),
    stroke('M3 -2C6 -1 5 3 1 3C-1 3 -2 1 -1 0', COLOR.ink, 3.4),
  ],
  splash: [
    solid(
      'M-2 -11C4 -14 5 -7 10 -7C15 -6 14 1 10 3C7 6 11 11 5 12C0 13 -1 8 -6 10C-12 12 -15 6 -11 2C-8 -1 -14 -6 -9 -9C-6 -11 -5 -9 -2 -11Z',
      COLOR.mine,
    ),
    solid(
      circle(16, -13, 4) + circle(-17, -12, 2.8) + circle(17, 14, 2.8) + circle(-14, 16, 4),
      COLOR.mine,
    ),
  ],
};
