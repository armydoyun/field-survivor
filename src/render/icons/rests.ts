/** 쉬어 가는 카드의 아이콘: 회복 · 골드. */
import { COLOR } from '../palette.ts';
import { circle, solid, stroke } from './layers.ts';
import type { Drawing } from './layers.ts';

export const HEAL_ICON: Drawing = [
  solid(
    'M0 18C-12 9 -20 2 -19 -7C-18 -17 -5 -19 0 -9C5 -19 18 -17 19 -7C20 2 12 9 0 18Z',
    COLOR.mineSoft,
  ),
  stroke('M-13 -5Q-13 -11 -8 -11.5', COLOR.paperBright, 3),
];

export const GOLD_ICON: Drawing = [
  solid(circle(7, 6, 12), COLOR.wood),
  solid(circle(-5, -4, 14), COLOR.highlight),
  stroke(circle(-5, -4, 8.5)),
];
