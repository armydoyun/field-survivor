/** 느려짐: 발밑의 납작한 자국. 적이 많으므로 반지름 · 장마다 구워 찍는다. */
import type { Point } from '../../sim/types.ts';
import { boilFrame } from '../boil.ts';
import { grain } from '../grain.ts';
import type { Scene } from '../scene.ts';
import { jitter, TURN } from '../sketch.ts';
import type { Pen } from '../sketch.ts';
import { blit } from '../sprites.ts';
import { COLOR } from '../palette.ts';

/** 자국의 가로 · 세로 반지름과 발밑의 깊이. 적 반지름의 배 */
const WIDE = 1.25;
const FLAT = 0.38;
const DEPTH = 1.12;
/** 둘레의 점 수 */
const POINTS = 30;
/** 흰 테의 굵기(px). 칠에 덮이고 바깥 절반만 보인다. */
const RIM = 2.4;

/** 둥글고 불규칙한 타원. 뾰족한 데가 없다. */
function paintSmear(pen: Pen, radius: number, frame: number, color: string): void {
  pen.beginPath();
  for (let index = 0; index < POINTS; index += 1) {
    const angle = (index / POINTS) * TURN;
    const swell =
      1 +
      Math.sin(angle * 3 + radius) * 0.09 +
      Math.sin(angle * 2 + radius * 2.3 + frame) * 0.07 +
      jitter(index + frame * 31) * 0.015;
    const x = Math.cos(angle) * radius * WIDE * swell;
    const y = Math.sin(angle) * radius * FLAT * swell;
    if (index === 0) pen.moveTo(x, y);
    else pen.lineTo(x, y);
  }
  pen.closePath();
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = RIM;
  pen.stroke();
  pen.fillStyle = grain(pen, color, 0.22);
  pen.fill();
}

/** alpha: 벗어난 뒤 옅어지는 진하기. seed는 적의 번호 */
export function drawSmear(
  scene: Scene,
  at: Point,
  { radius, seed, alpha }: { radius: number; seed: number; alpha: number },
): void {
  const { pen } = scene;
  const frame = boilFrame(scene, seed);
  const color = scene.ink.main;
  const before = pen.globalAlpha;
  pen.globalAlpha = before * Math.min(1, alpha);
  blit(
    pen,
    scene.sprites,
    { x: at.x, y: at.y + radius * DEPTH },
    {
      key: `slow:${radius}:${frame}:${color}`,
      size: radius * WIDE * 2.5 + 8,
      paint: (brush) => paintSmear(brush, radius, frame, color),
    },
  );
  pen.globalAlpha = before;
}
