/** 닫힌 고리의 테두리: 내 선과 같은 볼펜의 결(필압 · 겹친 획 · 덜 묻은 낱알). */
import type { Point } from '../sim/types.ts';
import { grain } from './grain.ts';
import type { Ink } from './ink.ts';
import { COLOR } from './palette.ts';
import { rounded, strokeStray } from './pen-line.ts';
import { fillRibbon, penSpots, strokeFlecks, traceRibbon } from './pen-stroke.ts';
import type { Spot } from './pen-stroke.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 다 그은 뒤의 굵기(px) */
export const RIM_WIDTH = 8;
/** 닫히는 순간에는 이만큼 굵다가 가라앉는다. */
const SNAP_WIDTH = 20;

/** 굵고 짧게 보이는 선이라 자리를 솎아도 티가 나지 않는다. */
const THIN_OUT = 2;

/** 덧그린 고리의 두 겹: [흔들림의 씨, 흔들리는 폭, 굵기의 배수] */
const ECHO_PASSES = [
  [41, 3.5, 1],
  [7, -1.5, 0.45],
] as const;
/** 획 한 번의 길이와 획에서 다음 획까지(자리 수) */
const ECHO_DASH = 9;
const ECHO_PERIOD = 12;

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

/** 덧그린 고리의 획들. 눌렀다 떼므로 가운데가 굵다. 닫힐 때 한 번만 셈한다(굵기 1 기준). */
export function createEchoRim(points: readonly Point[]): Spot[][] {
  return ECHO_PASSES.flatMap(([seed, off, thin]) => {
    const ring = [...points, points[0]].map(({ x, y }, index) => ({
      x: x + jitter(seed + index * 0.31) * off,
      y: y + jitter(seed + index * 0.31 + 97) * off,
    }));
    const spots = penSpots(ring, { tail: thin, head: thin });
    const dashes: Spot[][] = [];
    for (let at = seed % 5; at < spots.length - 1; at += ECHO_PERIOD) {
      const part = spots.slice(at, at + ECHO_DASH + 1);
      dashes.push(
        part.map((spot, index) => {
          const press = Math.sin((Math.PI * (index + 0.6)) / (part.length + 0.2));
          return { ...spot, width: spot.width * (0.35 + 0.65 * press) };
        }),
      );
    }
    return dashes;
  });
}

/** width는 지금의 굵기(px) */
export function drawEchoRim(pen: Pen, dashes: readonly Spot[][], ink: Ink, width: number): void {
  pen.fillStyle = grain(pen, ink.main, 0.34);
  pen.beginPath();
  for (const spots of dashes) traceRibbon(pen, spots, 0, spots.length - 1, width);
  pen.fill();
}
