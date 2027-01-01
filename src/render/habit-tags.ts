/** 버릇이 적의 몸에 남기는 표시: 멈춘 적의 '…', 교정 표시 ✓, 물감이 튄 방울. */
import type { Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { traceStroke } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import { disc, jitter } from './sketch.ts';

/** ✓가 마지막 이만큼(초) 동안 옅어진다. */
const CHECK_FADE = 0.5;
/** 물감 방울이 피해 간격(PAINT.every)을 넘겨 남아, 밟는 동안 옅어지지 않게 하는 시간 */
export const DAB_HOLD = 0.4;

/** 멈춘 적 머리 위의 '…' */
export function drawEllipsis(scene: Scene, at: Point, radius: number): void {
  const { pen } = scene;
  const y = at.y - radius - 8;
  pen.fillStyle = COLOR.ink;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2;
  for (const step of [-1, 0, 1]) {
    disc(pen, at.x + step * 7, y, 2.2);
    pen.stroke();
    pen.fill();
  }
}

/** 오른쪽 위의 초록 ✓. left는 남은 시간 */
export function drawCheck(scene: Scene, at: Point, radius: number, left: number): void {
  const { pen } = scene;
  const [x, y] = [at.x + radius * 0.7, at.y - radius - 4];
  const path = [
    { x: x - 5, y: y - 1 },
    { x: x - 1, y: y + 4 },
    { x: x + 8, y: y - 8 },
  ];
  pen.save();
  pen.globalAlpha = Math.min(1, left / CHECK_FADE);
  for (const [width, color] of [
    [6, COLOR.paperBright],
    [3.4, COLOR.proof],
  ] as const) {
    pen.fillStyle = color;
    pen.beginPath();
    traceStroke(pen, [path[0], path[1]], width);
    traceStroke(pen, [path[1], path[2]], width);
    pen.fill();
  }
  pen.restore();
}

/** 물감 방울의 자리(반지름의 비율)와 크기 */
const DABS = [
  [-0.95, 0.55, 3.6],
  [0.15, 1.05, 2.8],
  [1.05, 0.35, 3.2],
] as const;

/** 몸 둘레에 묻은 물감 세 방울. seed로 적마다 조금 다르게 */
export function drawDabs(
  scene: Scene,
  at: Point,
  { radius, seed, alpha }: { radius: number; seed: number; alpha: number },
): void {
  const { pen } = scene;
  pen.save();
  pen.globalAlpha = 0.9 * alpha;
  pen.fillStyle = COLOR.paint;
  DABS.forEach(([dx, dy, size], drop) => {
    const x = at.x + (dx + jitter(seed + drop) * 0.25) * radius;
    const y = at.y + (dy + jitter(seed + drop + 7) * 0.2) * radius;
    disc(pen, x, y, size);
    pen.fill();
  });
  pen.restore();
}
