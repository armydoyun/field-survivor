/** 버릇이 적의 몸에 남기는 표시: 멈춘 적의 '…', 교정 표시 ✓. 수십 개가 붙으므로 장마다 구워 찍는다. */
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { traceStroke, wobbledLine } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import { jitter, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** ✓가 마지막 이만큼(초) 동안 옅어진다. */
const CHECK_FADE = 0.5;
/** '…'의 점: 반지름 · 간격 · 장마다 흔들리는 폭(px) */
const DOT = 2.8;
const DOT_GAP = 7.5;
const DOT_SHIVER = 0.8;
/** 두 표시를 굽는 네모의 한 변(px) */
const SIZE = 28;

function paintDots(pen: Pen, frame: number): void {
  pen.fillStyle = grain(pen, COLOR.ink, 0.28);
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2;
  for (const step of [-1, 0, 1]) {
    const roll = step + frame * 7;
    pen.save();
    pen.translate(step * DOT_GAP + jitter(roll) * DOT_SHIVER, jitter(roll + 9) * DOT_SHIVER);
    wobblyCircle(pen, DOT, 0.22, roll);
    pen.stroke();
    pen.fill();
    pen.restore();
  }
}

function paintCheck(pen: Pen, frame: number): void {
  const [start, turn, end] = [
    { x: -5, y: -1 },
    { x: -1, y: 4 },
    { x: 8, y: -8 },
  ];
  for (const [width, color] of [
    [6, COLOR.paperBright],
    [3.4, COLOR.proof],
  ] as const) {
    pen.fillStyle = grain(pen, color, 0.22);
    pen.beginPath();
    traceStroke(pen, wobbledLine(start, turn, frame, 0.6, 3), width);
    traceStroke(pen, wobbledLine(turn, end, frame, 0.6, 3), width);
    pen.fill();
  }
}

/** 멈춘 적 머리 위의 '…'. seed는 적의 번호 */
export function drawEllipsis(scene: Scene, at: Point, radius: number, seed: number): void {
  const frame = boilFrame(scene, seed);
  blit(
    scene.pen,
    scene.sprites,
    { x: at.x, y: at.y - radius - 8 },
    { key: `hushed:${frame}`, size: SIZE, paint: (brush) => paintDots(brush, frame) },
  );
}

/** 오른쪽 위의 초록 ✓. left는 남은 시간 */
export function drawCheck(
  scene: Scene,
  at: Point,
  { radius, seed, left }: { radius: number; seed: number; left: number },
): void {
  const { pen } = scene;
  const frame = boilFrame(scene, seed);
  const alpha = pen.globalAlpha;
  pen.globalAlpha = Math.min(1, left / CHECK_FADE);
  blit(
    pen,
    scene.sprites,
    { x: at.x + radius * 0.7, y: at.y - radius - 4 },
    { key: `checked:${frame}`, size: SIZE, paint: (brush) => paintCheck(brush, frame) },
  );
  pen.globalAlpha = alpha;
}
