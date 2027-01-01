/** 무기의 아이콘. 완성형은 evolutions.ts */
import type { WeaponId } from '../../sim/types.ts';
import { COLOR } from '../palette.ts';
import { box, circle, cord, flat, place, solid, stroke } from './layers.ts';
import type { Drawing } from './layers.ts';

/** 왼쪽을 보는 연필 한 자루 */
export function pencil(color: string): Drawing {
  return [
    solid('M-9 -5.5L-20 0L-9 5.5Z', COLOR.wood),
    flat('M-20 0L-15 -2.6V2.6Z', COLOR.ink),
    solid('M-9 -5.5H12V5.5H-9Q-7 2.8 -9 0Q-7 -2.8 -9 -5.5Z', color),
    solid(box(12, -5.5, 8, 11, 2.5), COLOR.paperBright),
  ];
}

/** 오른쪽 위로 나는 종이비행기 */
export const PAPER_PLANE: Drawing = [
  solid('M19 -17L-19 -4L-6 3Z', COLOR.paperBright),
  solid('M19 -17L-6 3L-4 16L2 8Z', COLOR.mineSoft),
  solid('M19 -17L2 8L11 14Z', COLOR.paperBright),
];

/** 오른쪽으로 누운 지우개: 흰 고무에 남색 종이띠. rubber는 띠 밖 고무의 색(모래 지우개) */
export function rubberBlock(rubber: string): Drawing {
  return [
    solid(box(-19, -10, 38, 20, 6), COLOR.paperBright),
    solid('M3 -10H13Q19 -10 19 -4V4Q19 10 13 10H3Z', rubber),
    flat(box(-9, -10, 17, 20, 0.5), COLOR.ink),
    stroke('M-9 4.5H8', COLOR.paperBright),
    stroke(box(-19, -10, 38, 20, 6)),
  ];
}

/** 감아 놓은 테이프와 끝에서 풀려 나온 한 가닥(뜯긴 끝) */
export function tapeRoll(color: string): Drawing {
  return [
    solid('M-5 5L15 10Q18 11 16 13.5T17 18L-8 17Z', color),
    solid(circle(-5, -1, 15), color),
    solid(circle(-5, -1, 6.5), COLOR.paperBright),
    stroke('M-16 -6Q-13 -12 -7 -13', COLOR.paperBright),
  ];
}

/** 기운 손잡이의 압정. 바늘은 아래를 본다. */
export function pushpin(color: string): Drawing {
  return [
    stroke('M0 3V19'),
    solid('M-6 -12L-5 -2H5L6 -12Z', color),
    solid(box(-10, -17, 20, 6, 3), color),
    solid(box(-11, -3, 22, 6, 3), color),
  ];
}

export const WEAPON_ICONS: Record<WeaponId, Drawing> = {
  pencil: [place(pencil(COLOR.mine), { turn: -45 })],
  ruler: [
    place(
      [
        solid(box(-21, -7, 42, 14, 2), COLOR.wood),
        stroke('M-15 -7V-1M-9 -7V-3.5M-3 -7V-1M3 -7V-3.5M9 -7V-1M15 -7V-3.5'),
      ],
      { turn: -38 },
    ),
  ],
  compass: [
    stroke('M-13 18Q0 23 15 15', COLOR.mine),
    solid('M-3 -12L-13 14L-13.5 18L-10.5 15.5L1 -9Z', COLOR.steel),
    solid('M3 -12L14 10L14.5 15L10.5 12L-1 -9Z', COLOR.steel),
    solid(circle(0, -12, 5), COLOR.mine),
    stroke('M0 -17V-21'),
  ],
  tack: [place(pushpin(COLOR.mine), { turn: 28 })],
  band: [
    place(cord('M-17 0C-17 -13 17 -13 17 0C17 13 -17 13 -17 0Z', COLOR.teal, 3.6), {
      turn: -28,
    }),
  ],
  stapler: [
    solid(box(-19, 10, 38, 5, 2.5), COLOR.steel),
    stroke('M-13 10V4M14 5V8'),
    solid('M-19 4V-1Q-18 -10 -9 -10L12 -6Q19 -5 19 1V4Z', COLOR.mine),
    stroke('M-9 -3.5L11 -1', COLOR.paperBright),
  ],
  marker: [
    stroke('M-17 17H15', COLOR.highlight, 7),
    place(
      [
        solid('M-11 -3.5L-19 -4V1.5L-11 3.5Z', COLOR.highlight),
        solid('M-5 -6L-11 -3.5V3.5L-5 6Z', COLOR.paperBright),
        solid(box(-5, -6, 25, 12, 3), COLOR.highlight),
        stroke('M9 -6V6'),
      ],
      { turn: -48, x: 3, y: -4 },
    ),
  ],
  plane: PAPER_PLANE,
  eraser: [
    stroke('M-18 17Q-9 13 -2 17T14 16', COLOR.mineSoft, 3),
    place(rubberBlock(COLOR.paperBright), { turn: -28, y: -3 }),
  ],
  tape: tapeRoll(COLOR.tape),
};
