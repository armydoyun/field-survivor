/** 큰 고리가 밀쳐 낸 적의 뒤에 남는 둥근 바람 획. */
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import type { Ink } from './ink.ts';
import { fillRibbon, penSpots } from './pen-stroke.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';

const SHOVE_TIME = 0.35;
/** 획 두 겹의 [적의 가운데에서 뒤로 띄우는 거리(px), 벌어진 각(rad), 굵기] */
const ARCS = [
  [19, 0.8, 3.5],
  [28, 0.5, 2.5],
] as const;
const KNOTS = 6;

export interface ShoveMark {
  from: Point;
  spots: Point[];
  ink: Ink;
  age: number;
}

export function createShoveMark(from: Point, spots: Point[], ink: Ink): ShoveMark {
  return { from, spots, ink, age: 0 };
}

export function advanceShoveMarks(marks: ShoveMark[], dt: number): ShoveMark[] {
  for (const mark of marks) mark.age += dt;
  return marks.filter((mark) => mark.age < SHOVE_TIME);
}

/** at의 뒤(밀려온 쪽)를 감싸는 호 하나 */
function arc(at: Point, angle: number, [back, open, width]: (typeof ARCS)[number], seed: number) {
  const points = Array.from({ length: KNOTS }, (_, index) => {
    const turn = angle + Math.PI + open * ((index / (KNOTS - 1)) * 2 - 1);
    const reach = back + jitter(seed + index) * 1.2;
    return { x: at.x + Math.cos(turn) * reach, y: at.y + Math.sin(turn) * reach };
  });
  return penSpots(points, { tail: 1, head: width });
}

export function drawShoveMarks(scene: Scene, marks: readonly ShoveMark[]): void {
  const { pen } = scene;
  const frame = scene.settings.reducedEffects ? 0 : boilFrame(scene);
  for (const { from, spots, ink, age } of marks) {
    const progress = age / SHOVE_TIME;
    pen.globalAlpha = 1 - progress;
    pen.fillStyle = ink.main;
    spots.forEach((spot, index) => {
      const angle = Math.atan2(spot.y - from.y, spot.x - from.x);
      // 밀려난 적을 따라 조금 나아간다.
      const drift = 40 * Math.sqrt(progress);
      const at = { x: spot.x + Math.cos(angle) * drift, y: spot.y + Math.sin(angle) * drift };
      for (const shape of ARCS) {
        const line = arc(at, angle, shape, frame * 31 + index);
        fillRibbon(pen, line, 0, line.length - 1, 1);
      }
    });
  }
  pen.globalAlpha = 1;
}
