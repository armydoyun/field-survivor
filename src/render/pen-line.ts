/**
 * 볼펜으로 그은 선: 필압 · 겹친 가는 획 · 덜 묻은 낱알 · 꺾인 자리에 고인 잉크.
 * 결은 모두 세계 좌표와 이미 지나온 점으로만 정한다. 꼬리가 잘려도 남은 선의 결은 그대로다.
 */
import type { Point } from '../sim/types.ts';
import { COLOR, blend } from './palette.ts';
import type { Ink } from './ink.ts';
import { fillRibbon, penSpots, pressureAt, ripple, strokeFlecks, widthAt } from './pen-stroke.ts';
import type { Spot, Taper } from './pen-stroke.ts';
import { disc } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 꼬리에서 머리로 진해지는 단계 */
const SHADES = 12;
/** 이보다 크게 꺾이면(rad) 잉크가 고인다. */
const CORNER = 0.6;
/** 고인 점의 반지름: 그 자리 굵기의 배수 */
const POOL = 0.74;
/** 두 번째 획을 둥글리는 폭: 앞뒤로 이만큼의 자리를 평균한다. */
const ROUND = 4;

/** 꼬리에서 머리로 갈수록 진하다. */
const shadeAt = (ink: Ink, ratio: number): string => blend(ink.soft, ink.main, ratio * 1.4);

/** 크게 꺾인 점의 차례. 이웃 넷보다 크게 꺾인 곳만 고르고, 아직 정해지지 않은 머리 가까이는 뺀다. */
export function inkPools(points: readonly Point[]): number[] {
  const turnAt = (index: number): number => {
    const [before, at, after] = [points[index - 2], points[index], points[index + 2]];
    const cross = (at.x - before.x) * (after.y - at.y) - (at.y - before.y) * (after.x - at.x);
    const dot = (at.x - before.x) * (after.x - at.x) + (at.y - before.y) * (after.y - at.y);
    return Math.abs(Math.atan2(cross, dot));
  };
  const pools: number[] = [];
  for (let index = 4; index < points.length - 5; index += 1) {
    const turn = turnAt(index);
    if (turn < CORNER) continue;
    const before = Math.max(turnAt(index - 1), turnAt(index - 2));
    const after = Math.max(turnAt(index + 1), turnAt(index + 2));
    if (turn >= before && turn > after) pools.push(index);
  }
  return pools;
}

/** 앞뒤 몇 자리의 평균. 급히 꺾인 곳에서도 두 번째 획이 둥글게 돈다. 양 끝의 몇 자리는 없다. */
export function rounded(spots: readonly Spot[]): Spot[] {
  const list: Spot[] = [];
  for (let index = ROUND; index < spots.length - ROUND; index += 1) {
    const sum = { x: 0, y: 0, nx: 0, ny: 0 };
    for (let near = index - ROUND; near <= index + ROUND; near += 1) {
      const { x, y, nx, ny } = spots[near];
      sum.x += x;
      sum.y += y;
      sum.nx += nx;
      sum.ny += ny;
    }
    const count = ROUND * 2 + 1;
    const length = Math.hypot(sum.nx, sum.ny) || 1;
    const way = { nx: sum.nx / length, ny: sum.ny / length };
    list.push({ x: sum.x / count, y: sum.y / count, ...way, width: spots[index].width });
  }
  return list;
}

/** 가는 두 번째 획. 선의 한쪽에서 다른 쪽으로 넘나들어 가장자리 밖으로 군데군데 삐져나온다. */
export function strokeStray(pen: Pen, spots: readonly Spot[], start: number, end: number): void {
  pen.beginPath();
  let drawing = false;
  for (let index = start; index <= Math.min(end, spots.length - 1); index += 1) {
    const { x, y, nx, ny, width } = spots[index];
    if (ripple(x, y, 0.11, 4) < -0.25) {
      drawing = false;
      continue;
    }
    const side = Math.max(-1, Math.min(1, ripple(x, y, 0.045, 7) * 2.2)) * (width / 2 + 1.5);
    if (drawing) pen.lineTo(x + nx * side, y + ny * side);
    else pen.moveTo(x + nx * side, y + ny * side);
    drawing = true;
  }
  pen.stroke();
}

function fillPools(pen: Pen, points: readonly Point[], ink: Ink, taper: Taper): void {
  for (const index of inkPools(points)) {
    const [before, at, after] = [points[index - 1], points[index], points[index + 1]];
    const x = (before.x + at.x * 6 + after.x) / 8;
    const y = (before.y + at.y * 6 + after.y) / 8;
    const ratio = index / points.length;
    pen.fillStyle = shadeAt(ink, ratio);
    disc(pen, x, y, widthAt(taper, ratio) * pressureAt(x, y) * POOL);
    pen.fill();
  }
}

/** 볼펜 선 한 줄. points의 첫 점이 꼬리, 마지막 점이 머리다. */
export function drawPenLine(pen: Pen, points: readonly Point[], ink: Ink, taper: Taper): void {
  const spots = penSpots(points, taper);
  const second = rounded(spots);
  const last = spots.length - 1;
  pen.lineWidth = 1.2;
  for (let shade = 0; shade < SHADES; shade += 1) {
    const start = Math.floor((shade / SHADES) * last);
    const end = Math.min(last, Math.floor(((shade + 1) / SHADES) * last) + 1);
    const color = shadeAt(ink, (shade + 1) / SHADES);
    pen.fillStyle = color;
    pen.strokeStyle = color;
    fillRibbon(pen, spots, start, end);
    strokeStray(pen, second, start, end);
  }
  fillPools(pen, points, ink, taper);
  pen.strokeStyle = COLOR.paper;
  pen.lineWidth = 0.8;
  strokeFlecks(pen, spots);
}
