/** 봇이 그려 볼 수 있는 고리의 모양들. */
import type { Input } from '../../src/sim/types.ts';
import type { Leg } from './foresee.ts';

/** 네모의 가로 · 세로. 선 길이에 대한 비율이다(600px이면 120×120, 145×145, 185×110). */
const SIZES = [
  [0.2, 0.2],
  [0.242, 0.242],
  [0.308, 0.183],
  [0.183, 0.308],
] as const;
/** 마름모의 한 변 */
const DIAMONDS = [0.2, 0.24] as const;

const SIGNS = [-1, 1] as const;

/** 앞으로 GLANCE초 동안 걸을 길. 손이 늦으므로 그보다는 멀리 봐야 멈출 수 있다. */
const GLANCE = 0.75;

export function soon(plan: readonly Leg[]): Leg[] {
  let left = GLANCE;
  return plan.map(({ input, time }) => {
    const part = Math.min(time, left);
    left -= part;
    return { input, time: part };
  });
}

/** 지금 자리에서 시작해 되돌아오는 네 변짜리 길들 */
export function shapes(speed: number, trail: number): Leg[][] {
  const paths: Leg[][] = [];
  const leg = (x: number, y: number, reach: number): Leg => ({
    input: { x: x as Input['x'], y: y as Input['y'] },
    time: (reach * trail) / speed,
  });
  for (const sx of SIGNS) {
    for (const sy of SIGNS) {
      for (const [w, h] of SIZES) {
        const [across, back] = [leg(sx, 0, w), leg(-sx, 0, w)];
        const [away, home] = [leg(0, sy, h), leg(0, -sy, h)];
        paths.push([across, away, back, home], [away, across, home, back]);
      }
    }
    // 마름모: 한쪽으로 비스듬히 나갔다 돌아온다.
    for (const side of DIAMONDS) {
      for (const turn of SIGNS) {
        paths.push([
          leg(sx, turn, side),
          leg(sx, -turn, side),
          leg(-sx, -turn, side),
          leg(-sx, turn, side),
        ]);
        paths.push([
          leg(turn, sx, side),
          leg(-turn, sx, side),
          leg(-turn, -sx, side),
          leg(turn, -sx, side),
        ]);
      }
    }
  }
  return paths;
}
