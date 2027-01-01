/** 손으로 그은 네모: 두 번 덧그은 테, 진하게 칠한 면, 초점. */
import type { Point } from '../../sim/types.ts';
import { fillRibbon, penSpots, ripple, strokeFlecks } from '../pen-stroke.ts';
import { jitter } from '../sketch.ts';
import type { Pen } from '../sketch.ts';
import type { Drawing } from './index.ts';

/** 요소의 둥근 모서리와 같은 반지름(px) */
const CORNER = 8;
/** 둘레의 점 사이(px) */
const GAP = 5;
/** 초점은 네 변에서 이만큼 밖에 긋는다. */
const FOCUS_OUT = 5.5;

interface Stroke {
  /** 요소의 가장자리에서 밖으로 나간 거리(px) */
  out: number;
  width: number;
  alpha: number;
  seed: number;
  /** 손의 흔들림(px) */
  wobble: number;
  /** 긋기 시작하는 자리와 긋는 길이. 둘레의 비율이다. */
  from: number;
  length: number;
}

/** 둥근 네모의 둘레를 왼쪽 위 모서리 다음부터 시계 방향으로 at만큼 간 자리와 바깥 방향 */
function rimAt(width: number, height: number, radius: number, at: number) {
  const sides = [width, height, width, height].map((side) => Math.max(0, side - radius * 2));
  const arc = (Math.PI / 2) * radius;
  const corners = [
    [width - radius, radius],
    [width - radius, height - radius],
    [radius, height - radius],
    [radius, radius],
  ];
  let left = at % (sides.reduce((sum, side) => sum + side, 0) + arc * 4);
  for (let side = 0; ; side = (side + 1) % 4) {
    const start = (side - 1) * (Math.PI / 2);
    const [cx, cy] = corners[side];
    const turn = left <= sides[side] ? 0 : Math.min(Math.PI / 2, (left - sides[side]) / radius);
    const back = Math.max(0, sides[side] - left);
    if (left <= sides[side] + arc || side === 3) {
      const [nx, ny] = [Math.cos(start + turn), Math.sin(start + turn)];
      // 곧은 변에서는 바깥 방향의 오른쪽이 나아가는 방향이다.
      return { x: cx + nx * radius + ny * back, y: cy + ny * radius - nx * back, nx, ny };
    }
    left -= sides[side] + arc;
  }
}

/** 네모를 따라 손으로 그은 점들. 요소의 왼쪽 위가 (0, 0)이다. */
export function rimPoints(width: number, height: number, stroke: Stroke): Point[] {
  const { out, seed, wobble, from, length } = stroke;
  const [wide, tall] = [width + out * 2, height + out * 2];
  const radius = Math.min(CORNER + out, wide / 2, tall / 2);
  const around = (wide + tall) * 2 - radius * (8 - Math.PI * 2);
  const count = Math.max(8, Math.round((around * length) / GAP));
  return Array.from({ length: count + 1 }, (_, index) => {
    const spot = rimAt(wide, tall, radius, around * (from + (length * index) / count));
    const sway =
      ripple(spot.x, spot.y, 0.045, seed) * wobble + ripple(spot.x, spot.y, 0.21, seed) * 0.3;
    return { x: spot.x - out + spot.nx * sway, y: spot.y - out + spot.ny * sway };
  });
}

/** 라인 보일의 장마다 손의 흔들림이 다르다. 획이 시작하고 끝나는 자리는 그대로다. */
export function strokeRim(pen: Pen, { width, height, frame = 0 }: Drawing, line: Stroke): void {
  const stroke = { ...line, seed: line.seed + frame * 1.9 };
  // 필압과 낱알은 좌표로 정해지므로, 옮긴 자리에서 그어 테마다 결이 다르게 한다.
  const [shiftX, shiftY] = [stroke.seed * 97, stroke.seed * 61];
  const points = rimPoints(width, height, stroke).map(({ x, y }) => ({
    x: x + shiftX,
    y: y + shiftY,
  }));
  const spots = penSpots(points, { tail: stroke.width, head: stroke.width });
  pen.save();
  pen.translate(-shiftX, -shiftY);
  pen.globalAlpha = stroke.alpha;
  fillRibbon(pen, spots, 0, spots.length - 1);
  pen.globalAlpha = 1;
  pen.globalCompositeOperation = 'destination-out';
  pen.lineWidth = 0.5;
  strokeFlecks(pen, spots);
  pen.restore();
}

/** 첫 획: 둘레를 한 바퀴 돌고 처음과 살짝 겹친다. */
export const whole = (seed: number, width: number, out: number): Stroke => ({
  out,
  width,
  alpha: 0.82,
  seed,
  wobble: 0.8,
  from: 0.02,
  length: 1.03,
});

/** 둘째 획: 다른 곳에서 시작해 둘레의 4분의 3쯤을 살짝 어긋나게 덧긋는다. */
const again = (seed: number, width: number, out: number): Stroke => ({
  out,
  width,
  alpha: 0.7,
  seed: seed + 5.5,
  wobble: 2.4,
  from: 0.5 + 0.45 * jitter(seed),
  length: 0.76,
});

/** 진한 면 위의 비스듬한 펜 자국. 면 밖으로 나가지 않는다. */
function hatch(pen: Pen, { width, height, seed }: Drawing): void {
  pen.save();
  pen.beginPath();
  pen.roundRect(0, 0, width, height, CORNER);
  pen.clip();
  pen.strokeStyle = '#fffdf8';
  const lean = height * 0.55;
  for (let x = -lean, index = 0; x < width; index += 1) {
    const roll = seed * 13 + index * 3;
    pen.globalAlpha = 0.07 + 0.035 * jitter(roll);
    pen.lineWidth = 3.4 + 1.6 * jitter(roll + 1);
    pen.beginPath();
    pen.moveTo(x, height + 4);
    pen.quadraticCurveTo(x + lean / 2 + jitter(roll + 2) * 2, height / 2, x + lean, -4);
    pen.stroke();
    x += 8.5 + 2.5 * jitter(roll + 3);
  }
  pen.restore();
}

export function paintFrame(pen: Pen, drawing: Drawing): void {
  const { shape, seed } = drawing;
  if (shape === 'faint') {
    strokeRim(pen, drawing, whole(seed, 1.1, 0.7));
    return;
  }
  if (shape === 'filled') {
    hatch(pen, drawing);
    // 첫 획이 칠한 면의 가장자리에 걸친다. 면과 테 사이로 종이가 비치면 겹겹이 어수선해진다.
    strokeRim(pen, drawing, { ...whole(seed, 1.9, 0), wobble: 0.5 });
    strokeRim(pen, drawing, again(seed, 1, 1.3));
    return;
  }
  // 흔들려도 면이 선 밖으로 비치지 않게 조금 밖에 긋는다.
  const out = 0.7;
  const [first, second] = shape === 'bold' ? [2.6, 1.6] : [1.5, 1];
  strokeRim(pen, drawing, whole(seed, first, out));
  strokeRim(pen, drawing, again(seed, second, out + 0.6));
  if (shape === 'bold') strokeRim(pen, drawing, whole(seed + 9, 1.3, -6));
}

/** 초점: 파란 펜 한 줄 */
export function paintFocus(pen: Pen, drawing: Drawing): void {
  const seed = drawing.seed + 3;
  strokeRim(pen, drawing, { ...whole(seed, 2.7, FOCUS_OUT), alpha: 1, wobble: 0.7 });
}
