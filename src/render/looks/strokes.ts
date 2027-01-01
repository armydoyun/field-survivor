/** 소품이 함께 쓰는 펜질: 칠 결이 있는 면과 필압이 있는 획. */
import type { Point } from '../../sim/types.ts';
import { grain } from '../grain.ts';
import { COLOR } from '../palette.ts';
import { tracePolygon, traceStroke, wobbledLine } from '../pen-shapes.ts';
import type { Pen } from '../sketch.ts';

/** 소품 하나를 점의 가운데 (0, 0)에 그린다. frame은 라인 보일의 장 */
export type Look = (pen: Pen, frame: number) => void;

/** 획이 장마다 흔들리는 폭과 그 점 사이(px). 작은 그림이라 촘촘하고 얕다. */
const WOBBLE = 0.3;
const GAP = 3;

export type Spot = readonly [number, number];

const at = ([x, y]: Spot): Point => ({ x, y });

/** 점들을 차례로 잇는 필압 획 */
export function stroke(
  pen: Pen,
  spots: readonly Spot[],
  frame: number,
  width: number,
  color: string = COLOR.ink,
): void {
  pen.fillStyle = color;
  pen.beginPath();
  for (let index = 1; index < spots.length; index += 1) {
    const [from, to] = [at(spots[index - 1]), at(spots[index])];
    traceStroke(pen, wobbledLine(from, to, frame, WOBBLE, GAP), width);
  }
  pen.fill();
}

/** 색을 칠하고 둘레를 긋는다. */
export function patch(
  pen: Pen,
  spots: readonly Spot[],
  color: string,
  frame: number,
  width = 1.7,
): void {
  pen.fillStyle = grain(pen, color, 0.18);
  pen.beginPath();
  tracePolygon(pen, spots.map(at));
  pen.fill();
  stroke(pen, [...spots, spots[0]], frame, width);
}
