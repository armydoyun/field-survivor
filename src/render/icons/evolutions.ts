/** 완성형 무기의 아이콘. 게임 속 모습과 같은 색과 모양을 쓴다. */
import type { Branch, WeaponId } from '../../sim/types.ts';
import { CRUMB_FILL } from '../eraser-crumb.ts';
import { COLOR } from '../palette.ts';
import { box, circle, cord, flat, place, solid, stroke } from './layers.ts';
import type { Drawing } from './layers.ts';
import { PAPER_PLANE, pencil, pushpin, rubberBlock, tapeRoll } from './weapons.ts';

/** 도는 바늘. 위쪽을 지나 오른쪽으로 돈다. */
const NEEDLE: Drawing = [solid('M9 0L-2 -4.5L-8 -2.5V2.5L-2 4.5Z', COLOR.steel)];

export const EVOLUTION_ICONS: Record<WeaponId, Record<Branch, Drawing>> = {
  pencil: {
    // 샤프
    A: [
      place(
        [
          stroke('M-15 0H-21'),
          solid('M-7 -4.5L-15 -1.6V1.6L-7 4.5Z', COLOR.paperBright),
          solid(box(16, -2.6, 5, 5.2), COLOR.mine),
          solid(box(-7, -4.5, 23, 9, 2), COLOR.steel),
          stroke('M-3 -4.5V4.5M1 -4.5V4.5M6 -7.5H15V-4.5'),
        ],
        { turn: -45 },
      ),
    ],
    // 색연필
    B: [
      place(pencil(COLOR.violet), { x: -9, y: 1, turn: 65, scale: 0.86 }),
      place(pencil(COLOR.teal), { x: 9, y: 1, turn: 115, scale: 0.86 }),
      place(pencil(COLOR.mine), { y: -1, turn: 90, scale: 0.92 }),
    ],
  },
  ruler: {
    // 줄자
    A: [
      solid('M2 8H20V15H2Z', COLOR.highlight),
      stroke('M20 5V18M10 8V11.5M15 8V11.5'),
      solid(box(-20, -14, 27, 29, 8), COLOR.mine),
      solid(circle(-6.5, 0, 6), COLOR.paperBright),
    ],
    // 삼각자
    B: [
      solid('M-17 -19L20 17H-17ZM-9 0V9H0.5Z', COLOR.mineSoft),
      stroke('M-10 17V13.5M-4 17V13.5M2 17V13.5M8 17V13.5'),
    ],
  },
  compass: {
    // 큰 원
    A: [
      stroke(circle(0, 1, 17), COLOR.mine, 3),
      flat(circle(0, 1, 2.6), COLOR.ink),
      place(NEEDLE, { x: 2, y: -16, turn: 6, scale: 1.1 }),
    ],
    // 겹원
    B: [
      stroke(circle(0, 0, 18), COLOR.mine, 2.6),
      stroke(circle(0, 0, 8.5), COLOR.mineSoft, 2.6),
      place(NEEDLE, { x: 12.5, y: -13, turn: 45, scale: 0.8 }),
      place(NEEDLE, { x: -6, y: 6, turn: 45, scale: 0.8 }),
    ],
  },
  tack: {
    // 압정 상자
    A: [
      place(pushpin(COLOR.mine), { x: -8, y: -6, turn: 165, scale: 0.72 }),
      place(pushpin(COLOR.mine), { x: 9, y: -6, turn: 195, scale: 0.72 }),
      solid(box(-19, 0, 38, 19, 2.5), COLOR.wood),
      solid(box(-9, 5.5, 18, 8, 2), COLOR.paperBright),
    ],
    // 자석 압정
    B: [
      stroke('M0 6V20'),
      solid('M-14 -17H-6V-7A6 6 0 0 0 6 -7V-17H14V-7A14 14 0 0 1 -14 -7Z', COLOR.mine),
      solid('M-14 -17H-6V-11H-14ZM6 -17H14V-11H6Z', COLOR.paperBright),
    ],
  },
  band: {
    // 새총
    A: [
      ...cord('M0 19V3Q-12 0 -12 -14M0 3Q12 0 12 -14', COLOR.wood, 4.5),
      stroke('M-12 -14Q-2 -2 0 -2Q2 -2 12 -14', COLOR.teal, 3),
      solid(circle(0, -4, 4.5), COLOR.steel),
    ],
    // 뭉치
    B: [
      place(
        cord(
          'M0 0C-6 -13 -19 -9 -18 0C-19 9 -6 13 0 0C6 -13 19 -9 18 0C19 9 6 13 0 0Z',
          COLOR.violet,
          3.4,
        ),
        { turn: -25 },
      ),
    ],
  },
  stapler: {
    // 타카
    A: [
      solid('M4 -2H15L19 17H9Z', COLOR.mine),
      stroke('M4 5Q-2 5 -1 -2'),
      solid(box(-13, -14, 32, 13, 4), COLOR.mine),
      solid(box(-17, -11, 6, 13, 1.5), COLOR.steel),
      stroke('M-19 14V8H-9V14'),
    ],
    // 제본기: 종이 묶음을 문 집게
    B: [
      solid(box(-13, -4, 30, 24, 2), COLOR.mineSoft),
      solid(box(-17, -7, 30, 24, 2), COLOR.paperBright),
      stroke('M-11 5H7M-11 11H1', COLOR.mine),
      stroke('M-7 -9L-4.5 -17Q-4 -20 -2 -20Q0 -20 0.5 -17L3 -9'),
      solid('M-9 -11H5L9 -1H-13Z', COLOR.ink),
    ],
  },
  marker: {
    // 굵은 마커
    A: [
      stroke('M-15 15Q-5 9 2 15T17 13', COLOR.highlight, 10),
      place(
        [
          solid('M-6 -5.5L-17 -7V2L-6 5.5Z', COLOR.highlight),
          solid(box(-6, -9, 26, 18, 4), COLOR.ink),
          stroke('M4 -3H14', COLOR.highlight),
        ],
        { turn: -48, x: 2, y: -3, scale: 0.88 },
      ),
    ],
    // 표시
    B: [
      stroke('M-15 8L13 -4', COLOR.highlight, 14),
      ...cord('M-11 0L-3 9L14 -13', COLOR.mine, 3.2),
    ],
  },
  plane: {
    // 편대
    A: [
      place(PAPER_PLANE, { x: 8, y: -9, scale: 0.6 }),
      place(PAPER_PLANE, { x: -10, y: -4, scale: 0.5 }),
      place(PAPER_PLANE, { x: 8, y: 13, scale: 0.5 }),
    ],
    // 폭격기: 날개의 줄무늬
    B: [
      solid('M20 -18L-20 -9L-6 5L8 20Z', COLOR.paperBright),
      stroke('M-12 -11L-2 -1M-5 -12.5L2 -5M11 12L1 2M12.5 5L5 -2', COLOR.mine, 3),
      stroke('M20 -18L-6 5'),
    ],
  },
  eraser: {
    // 지우개 가루
    A: [
      place(rubberBlock(COLOR.paperBright), { turn: -30, x: -3, y: -9, scale: 0.78 }),
      // 말린 지우개 똥 세 덩이와 부스러기
      solid('M-19 13Q-18 5 -10 5Q-3 5 -2 11Q-6 14 -8 11Q-10 9 -13 11Q-15 15 -19 13Z', CRUMB_FILL),
      solid('M-5 20Q-3 12 5 14Q12 16 11 22Q7 23 6 20Q3 17 0 19Q-2 23 -5 20Z', CRUMB_FILL),
      solid('M8 8Q12 2 18 5Q23 9 19 14Q15 13 16 11Q16 8 13 9Q9 12 8 8Z', CRUMB_FILL),
      flat(circle(-4, 7, 1.4), COLOR.inkSoft),
      flat(circle(15, 19, 1.4), COLOR.inkSoft),
    ],
    // 모래 지우개
    B: [
      place(rubberBlock(COLOR.steel), { turn: -28 }),
      flat(circle(8, -6, 1.3), COLOR.ink),
      flat(circle(13, -6, 1.3), COLOR.ink),
      flat(circle(12, -12, 1.3), COLOR.ink),
      stroke('M-18 16Q-8 11 2 16', COLOR.mineSoft, 3),
    ],
  },
  tape: {
    // 양면테이프: 떼어 낸 흰 이형지
    A: [
      ...tapeRoll(COLOR.tape),
      solid('M7 6Q14 -2 13 -12L19 -14Q22 -1 13 9Z', COLOR.paperBright),
      stroke('M-3 12H10', COLOR.paperBright),
    ],
    // 박스 테이프: 손잡이 달린 테이프 끊개
    B: [
      solid('M2 -2L19 12Q21 17 15 19L-2 4Z', COLOR.mine),
      solid('M-20 11L-11 6L-9 14L-19 17Z', COLOR.tape),
      solid(circle(-4, -5, 13), COLOR.tape),
      solid(circle(-4, -5, 5), COLOR.paperBright),
      stroke('M-18 3L-9 8', COLOR.ink),
    ],
  },
};
