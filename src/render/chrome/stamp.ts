/** 고무도장: 고르지 않게 찍힌 두 겹 테와 군데군데 덜 찍힌 자국, 아직 안 찍힌 자리. 글자는 화면이 쓴다. */
import type { Point } from '../../sim/types.ts';
import { fillRibbon, penSpots, strokeFlecks } from '../pen-stroke.ts';
import type { Spot } from '../pen-stroke.ts';
import { TURN, jitter } from '../sketch.ts';
import type { Pen } from '../sketch.ts';
import { rimPoints } from './frame.ts';
import type { Drawing } from './index.ts';

/** [가장자리에서 안으로 들어간 거리, 굵기](px) */
const RINGS = [
  [1.4, 2.4],
  [5, 1.1],
] as const;
/** 덜 찍힌 자리의 수와 그 크기(px) */
const WORN = 4;
const WORN_SIZE = 9;

/** 동그란 도장은 타원, 길쭉한 것(알림)은 둥근 네모를 따라간다. */
function ringPoints(drawing: Drawing, inset: number): Point[] {
  const { width, height, frame = 0 } = drawing;
  // 장마다 테가 다르게 떨린다. 덜 찍힌 자리(wear)는 그대로다.
  const seed = drawing.seed + frame * 1.9;
  if (width > height * 1.3) {
    const line = { out: -inset, width: 0, alpha: 1, wobble: 0.5, from: 0, length: 1.01 };
    return rimPoints(width, height, { ...line, seed });
  }
  return Array.from({ length: 61 }, (_, index) => {
    const angle = (index / 60) * TURN;
    const sway = 0.35 * Math.sin(angle * 3 + seed) + 0.25 * Math.sin(angle * 7 + seed * 2);
    return {
      x: width / 2 + Math.cos(angle) * (width / 2 - inset + sway),
      y: height / 2 + Math.sin(angle) * (height / 2 - inset + sway),
    };
  });
}

/** 누르는 힘이 한쪽으로 쏠려 굵기가 천천히 달라진다. */
function press(spots: Spot[], seed: number): Spot[] {
  return spots.map((spot, index) => ({
    ...spot,
    width: spot.width * (1 + 0.32 * Math.sin((index / spots.length) * TURN + seed * 1.9)),
  }));
}

/** 잉크가 덜 묻은 자리: 테 위의 몇 군데에 낱알이 모여 빠진다. */
function wear(pen: Pen, rim: readonly Point[], seed: number): void {
  pen.beginPath();
  for (let spot = 0; spot < WORN; spot += 1) {
    const roll = seed * 7 + spot * 13;
    const share = (spot + 0.5 + jitter(roll) * 0.4) / WORN;
    const center = rim[Math.floor(share * (rim.length - 1))];
    for (let grain = 0; grain < 30; grain += 1) {
      const at = roll + grain * 3 + 1;
      // 곱한 난수라 가운데에 많이 모인다.
      const x = center.x + jitter(at) * jitter(at + 0.5) * WORN_SIZE;
      const y = center.y + jitter(at + 1) * jitter(at + 1.5) * WORN_SIZE;
      const size = 0.55 + 0.4 * jitter(at + 2);
      pen.moveTo(x + size, y);
      pen.arc(x, y, size, 0, TURN);
    }
  }
  pen.fill();
}

export function paintStamp(pen: Pen, drawing: Drawing): void {
  const rings = RINGS.map(([inset, width]) => {
    const spots = penSpots(ringPoints(drawing, inset), { tail: width, head: width });
    return press(spots, drawing.seed);
  });
  pen.globalAlpha = 0.9;
  for (const spots of rings) fillRibbon(pen, spots, 0, spots.length - 1);
  pen.globalAlpha = 0.85;
  pen.globalCompositeOperation = 'destination-out';
  pen.lineWidth = 0.7;
  for (const spots of rings) strokeFlecks(pen, spots);
  wear(pen, rings[0], drawing.seed);
}

/** 아직 안 찍힌 자리: 옅은 점선 */
export function paintBlank(pen: Pen, drawing: Drawing): void {
  pen.lineWidth = 1.4;
  pen.setLineDash([5, 5.5]);
  pen.beginPath();
  for (const { x, y } of ringPoints(drawing, 1.4)) pen.lineTo(x, y);
  pen.stroke();
}
