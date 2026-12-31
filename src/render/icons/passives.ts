/** 도구의 아이콘. */
import type { PassiveId } from '../../sim/types.ts';
import { COLOR } from '../palette.ts';
import { box, circle, flat, place, solid, stroke } from './layers.ts';
import type { Drawing } from './layers.ts';

export const PASSIVE_ICONS: Record<PassiveId, Drawing> = {
  // 진한 심: 가까이 본 연필심과 굵은 획
  lead: [
    stroke('M-16 18H16', COLOR.ink, 4),
    solid('M-12 -8L0 16L12 -8Z', COLOR.wood),
    flat('M-5.6 5L0 16L5.6 5Q0 2 -5.6 5Z', COLOR.ink),
    solid('M-12 -20H12V-8Q8 -4 4 -8Q0 -4 -4 -8Q-8 -4 -12 -8Z', COLOR.mine),
  ],
  coffee: [
    stroke('M-7 -11Q-10 -14 -7 -17T-7 -22M1 -11Q-2 -14 1 -17T1 -22', COLOR.inkSoft),
    stroke('M10 -1Q19 -3 18 5Q17 12 9 11'),
    solid('M-15 -6H11L9 14Q8 18 4 18H-8Q-12 18 -13 14Z', COLOR.paperBright),
    flat('M-13.2 2H9.3L8.6 9H-12.5Z', COLOR.mineSoft),
  ],
  lens: [
    place([solid(box(12, -3.5, 13, 7, 3.5), COLOR.wood)], { x: -5, y: -5, turn: 45 }),
    solid(circle(-5, -5, 13), COLOR.mineWash),
    stroke('M-12 -6Q-11 -12 -5 -12.5', COLOR.paperBright, 3),
  ],
  shoes: [
    solid('M-18 -9Q-12 -6 -8 -11L-5 -12L5 -1Q18 1 19 9H-18Z', COLOR.mine),
    solid(box(-19, 8, 39, 6, 3), COLOR.paperBright),
    stroke('M-4 -4L1 -8M1 1L5 -3', COLOR.paperBright),
  ],
  // 자석 압정과 헷갈리지 않게 보라색이고 기울었다.
  magnet: [
    place(
      [
        solid('M-14 12H-5V-3A5 5 0 0 1 5 -3V12H14V-3A14 14 0 0 0 -14 -3Z', COLOR.violet),
        solid('M-14 5H-5V12H-14ZM5 5H14V12H5Z', COLOR.paperBright),
        stroke('M-9.5 16V20M9.5 16V20', COLOR.inkSoft),
      ],
      { turn: 38, x: 2, y: -2 },
    ),
  ],
  bandage: [
    place(
      [
        solid(box(-21, -7.5, 42, 15, 7.5), COLOR.wood),
        solid(box(-7, -7.5, 14, 15, 0.5), COLOR.paperBright),
        flat(circle(-13, 0, 1.5) + circle(13, 0, 1.5), COLOR.ink),
      ],
      { turn: -38 },
    ),
  ],
  inkwell: [
    solid(box(-16, -6, 32, 24, 7), COLOR.paperBright),
    flat('M-14 5Q-7 2 0 5T14 5V11Q14 16 9 16H-9Q-14 16 -14 11Z', COLOR.mine),
    solid(box(-8, -12, 16, 7, 1), COLOR.paperBright),
    solid(box(-11, -19, 22, 8, 3), COLOR.ink),
  ],
  // 먹지: 종이 밑에 깔린 짙은 장
  carbon: [
    place([solid(box(-11, -14, 24, 31, 2), COLOR.ink)], { turn: 10, x: 3, y: 1 }),
    solid(box(-17, -19, 25, 31, 2), COLOR.paperBright),
    stroke('M-11 -11H2M-11 -4H2M-11 3H-4', COLOR.mine),
  ],
  glue: [
    place(
      [
        solid(box(-5.5, -20, 11, 15, 4), COLOR.paperBright),
        solid(box(-8, -9, 16, 6, 1.5), COLOR.steel),
        solid(box(-8, -3, 16, 23, 2.5), COLOR.teal),
        flat(box(-4, 3, 8, 10, 2), COLOR.paperBright),
      ],
      { turn: 24 },
    ),
  ],
  // 덧그리기: 고리 위에 어긋나게 한 번 더
  echo: [
    stroke('M-4 -17C9 -19 14 -9 10 0C7 9 -5 12 -13 6C-21 -1 -17 -15 -4 -17Z', COLOR.mineSoft, 3.4),
    stroke('M4 -9C17 -11 21 0 17 8C13 18 0 20 -7 14C-14 7 -9 -7 4 -9Z', COLOR.mine, 3.4),
  ],
  // 압지: 손잡이가 달린 둥근 누르개와 찍어 낸 잉크
  blotter: [
    stroke('M-17 19H-9M-3 19H4', COLOR.mine, 3),
    solid('M-19 0Q0 22 19 0Z', COLOR.paperBright),
    solid(box(-20, -6, 40, 7, 2.5), COLOR.wood),
    solid('M-3 -6L-4.5 -11H4.5L3 -6Z', COLOR.wood),
    solid(circle(0, -14.5, 5.5), COLOR.wood),
  ],
};
