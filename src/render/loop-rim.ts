/** 닫힌 고리의 테두리: 내 선과 같은 볼펜의 결(필압 · 겹친 획 · 덜 묻은 낱알). */
import type { Point } from '../sim/types.ts';
import type { Ink } from './ink.ts';
import { COLOR } from './palette.ts';
import { rounded, strokeStray } from './pen-line.ts';
import { fillRibbon, penSpots, strokeFlecks } from './pen-stroke.ts';
import type { Spot } from './pen-stroke.ts';
import type { Pen } from './sketch.ts';

/** 다 그은 뒤의 굵기(px) */
export const RIM_WIDTH = 8;
/** 닫히는 순간에는 이만큼 굵다가 가라앉는다. */
const SNAP_WIDTH = 20;

/** 굵고 짧게 보이는 선이라 자리를 솎아도 티가 나지 않는다. */
const THIN_OUT = 2;

export interface Rim {
  spots: Spot[];
  /** 곁에 겹친 가는 획 */
  second: Spot[];
}

/** 닫힐 때 한 번만 셈한다. */
export function createRim(points: readonly Point[]): Rim {
  const fine = penSpots([...points, points[0]], { tail: RIM_WIDTH, head: RIM_WIDTH });
  const spots = fine.filter((_, index) => index % THIN_OUT === 0 || index === fine.length - 1);
  return { spots, second: rounded(spots) };
}

/** settled: 굵게 번쩍인 뒤 제 굵기로 가라앉은 정도(0 ~ 1) */
export function drawRim(pen: Pen, { spots, second }: Rim, ink: Ink, settled: number): void {
  const last = spots.length - 1;
  pen.fillStyle = ink.main;
  pen.strokeStyle = ink.main;
  fillRibbon(pen, spots, 0, last, (SNAP_WIDTH + (RIM_WIDTH - SNAP_WIDTH) * settled) / RIM_WIDTH);
  pen.lineWidth = 2;
  strokeStray(pen, second, 0, last);
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 1.8;
  pen.beginPath();
  for (const { x, y } of spots) pen.lineTo(x, y);
  pen.stroke();
  pen.lineWidth = 0.9;
  strokeFlecks(pen, spots);
}
