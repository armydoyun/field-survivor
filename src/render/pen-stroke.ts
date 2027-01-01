/** 필압이 있는 획 하나: 선을 잘게 나눈 자리와 그 굵기. 내 선과 화면의 테가 함께 쓴다. */
import type { Point } from '../sim/types.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 선을 이만큼의 간격으로 잘게 나눈다(px). */
const STEP = 3;
/** 필압: 굵기가 달라지는 폭 */
const PRESSURE = 0.4; /** 자리마다 정해진 난수(-1 ~ 1)가 이 값을 넘으면 잉크가 덜 묻는다. */
const FLECK_FROM = 0.72;
/** 낱알의 길이(px) */
const FLECK = 1.1;

/** 잘게 나눈 선의 한 자리. nx, ny는 선의 왼쪽을 보는 길이 1의 방향 */
export interface Spot extends Point {
  nx: number;
  ny: number;
  /** 그 자리의 굵기 */
  width: number;
}

/** 꼬리와 머리의 굵기(px) */
export interface Taper {
  tail: number;
  head: number;
}

/** 세계 좌표의 부드러운 물결(-1 ~ 1). seed마다 다른 무늬 */
export function ripple(x: number, y: number, rate: number, seed: number): number {
  return (
    Math.sin(x * rate + y * rate * 0.7 + seed) * 0.55 +
    Math.sin(x * rate * -0.6 + y * rate * 1.15 + seed * 2.3) * 0.45
  );
}

/** 필압: 그 자리의 굵기 배율(0.6 ~ 1.4) */
export function pressureAt(x: number, y: number): number {
  return 1 + PRESSURE * ripple(x, y, 0.06, 1);
}

/** 꼬리에서 머리로 갈수록 굵다. ratio는 꼬리 0 ~ 머리 1 */
export const widthAt = ({ tail, head }: Taper, ratio: number): number =>
  tail + (head - tail) * Math.min(1, ratio * 1.1);

function spotAt(x: number, y: number, dx: number, dy: number, base: number): Spot {
  const length = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / length, ny: dx / length, width: base * pressureAt(x, y) };
}

/**
 * smoothPath와 같은 곡선 위의 자리들. 토막마다 이웃한 점 셋만 보므로 다른 곳이 바뀌어도 움직이지 않는다.
 */
export function penSpots(points: readonly Point[], taper: Taper): Spot[] {
  const spots: Spot[] = [];
  const last = points.length - 1;
  let from = points[0];
  for (let index = 1; index < last; index += 1) {
    const [turn, next] = [points[index], points[index + 1]];
    const to = { x: (turn.x + next.x) / 2, y: (turn.y + next.y) / 2 };
    const length =
      Math.hypot(turn.x - from.x, turn.y - from.y) + Math.hypot(to.x - turn.x, to.y - turn.y);
    const steps = Math.max(1, Math.round(length / STEP));
    const base = widthAt(taper, index / last);
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      const [a, b, c] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
      const x = from.x * a + turn.x * b + to.x * c;
      const y = from.y * a + turn.y * b + to.y * c;
      const dx = (turn.x - from.x) * (1 - t) + (to.x - turn.x) * t;
      const dy = (turn.y - from.y) * (1 - t) + (to.y - turn.y) * t;
      spots.push(spotAt(x, y, dx, dy, base));
    }
    from = to;
  }
  const end = points[last];
  const [dx, dy] = [end.x - from.x, end.y - from.y];
  const { head } = taper;
  spots.push(spotAt(from.x, from.y, dx, dy, head), spotAt(end.x, end.y, dx, dy, head));
  return spots;
}

/** 굵기가 달라지는 띠. 옆 띠와 한 자리를 겹쳐 틈이 없다. grow는 굵기의 배수 */
export function fillRibbon(
  pen: Pen,
  spots: readonly Spot[],
  start: number,
  end: number,
  grow = 1,
): void {
  pen.beginPath();
  traceRibbon(pen, spots, start, end, grow);
  pen.fill();
}

/** 띠의 윤곽 하나를 지금 경로에 더한다. 여러 획을 한 번에 칠할 때 쓴다. */
export function traceRibbon(
  pen: Pick<Pen, 'moveTo' | 'lineTo'>,
  spots: readonly Spot[],
  start = 0,
  end = spots.length - 1,
  grow = 1,
): void {
  const half = grow / 2;
  for (let index = start; index <= end; index += 1) {
    const { x, y, nx, ny, width } = spots[index];
    if (index === start) pen.moveTo(x + nx * width * half, y + ny * width * half);
    else pen.lineTo(x + nx * width * half, y + ny * width * half);
  }
  for (let index = end; index >= start; index -= 1) {
    const { x, y, nx, ny, width } = spots[index];
    pen.lineTo(x - nx * width * half, y - ny * width * half);
  }
}

/** 덜 묻은 낱알. 줄무늬로 이어지지 않게 자리마다 따로 흩어진 짧은 점이다. */
export function strokeFlecks(pen: Pen, spots: readonly Spot[]): void {
  pen.beginPath();
  for (const { x, y, nx, ny, width } of spots) {
    const chance = jitter(x * 0.37 + y * 1.13);
    if (chance < FLECK_FROM) continue;
    const side = jitter(x * 0.71 + y * 0.29) * width * 0.38;
    const [left, top] = [x + nx * side, y + ny * side];
    pen.moveTo(left, top);
    pen.lineTo(left + ny * FLECK, top - nx * FLECK);
  }
  pen.stroke();
}
