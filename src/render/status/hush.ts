/** '정숙'에 멈춤: 머리 위의 '…'. 수십 개가 붙으므로 장마다 구워 찍는다. */
import type { Point } from '../../sim/types.ts';
import { boilFrame } from '../boil.ts';
import { grain } from '../grain.ts';
import { COLOR } from '../palette.ts';
import type { Scene } from '../scene.ts';
import { jitter, wobblyCircle } from '../sketch.ts';
import type { Pen } from '../sketch.ts';
import { blit } from '../sprites.ts';

/** 점: 반지름 · 간격 · 장마다 흔들리는 폭(px) */
const DOT = 2.8;
const DOT_GAP = 7.5;
const DOT_SHIVER = 0.8;
/** 표시를 굽는 네모의 한 변(px) */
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
