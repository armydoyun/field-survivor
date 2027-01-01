/** 테이프에 붙은 적의 몸에 남는 테이프 조각. 크기는 적의 반지름으로만 정해진다. */
import type { Enemy, Point } from '../sim/types.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 멈칫이 풀린 뒤 옅어지는 시간(초) */
export const PATCH_FADE = 0.15;
const ALPHA = 0.82;
const EDGE = '#9f7a40';
/** 일반 적은 비스듬히 한 장, 정예는 X자 두 장. 각(rad)과 반길이(반지름의 배수) */
const ONE = { angles: [-0.6], reach: 1.4 } as const;
const CROSS = { angles: [-0.72, 0.72], reach: 1.25 } as const;
const CROSS_HALF_WIDTH = 4.5;

/** until(붙어 있는 마지막 시각)로 본 지금의 진하기. 0이면 조각이 없다. */
export function patchAlpha(until: number | undefined, time: number): number {
  if (until === undefined) return 0;
  return Math.min(1, Math.max(0, 1 - (time - until) / PATCH_FADE));
}

/** 뜯긴 끝: x 자리에서 위에서 아래(또는 거꾸로)로 두 번 완만하게 굽이친다. */
function torn(pen: Pen, x: number, from: number, to: number, depth: number): void {
  const step = (to - from) / 2;
  for (const [index, bite] of [depth, -depth * 0.7].entries()) {
    const y = from + step * index;
    pen.quadraticCurveTo(x + bite, y + step / 2, x, y + step);
  }
}

/** (0, 0) 가운데에 가로로 놓인 조각 하나와 흰 광택 한 줄 */
function paintPiece(pen: Pen, half: number, wide: number): void {
  const depth = Math.min(2.6, wide * 0.6);
  pen.beginPath();
  pen.moveTo(-half, -wide);
  pen.lineTo(half, -wide);
  torn(pen, half, -wide, wide, depth);
  pen.lineTo(-half, wide);
  torn(pen, -half, wide, -wide, depth);
  pen.closePath();
  pen.globalAlpha = ALPHA;
  pen.fillStyle = grain(pen, COLOR.tape, 0.3);
  pen.fill();
  pen.strokeStyle = EDGE;
  pen.lineWidth = 0.9;
  pen.stroke();
  pen.globalAlpha = 0.75;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = Math.max(1, wide * 0.3);
  pen.beginPath();
  pen.moveTo(-half * 0.72, -wide * 0.4);
  pen.lineTo(half * 0.45, -wide * 0.45);
  pen.stroke();
  pen.globalAlpha = 1;
}

/** 붙어 있으면 조각을 그리고 true. 그때는 멈칫의 심을 그리지 않는다. */
export function drawTapePatch(scene: Scene, enemy: Enemy, at: Point): boolean {
  const alpha = patchAlpha(enemy.memory.taped, scene.state.time);
  if (alpha <= 0) return false;
  const elite = enemy.rank === 'elite';
  const { angles, reach } = elite ? CROSS : ONE;
  const half = enemy.radius * reach;
  const wide = elite ? CROSS_HALF_WIDTH : Math.max(3, enemy.radius * 0.3);
  const before = scene.pen.globalAlpha;
  scene.pen.globalAlpha = before * alpha;
  blit(scene.pen, scene.sprites, at, {
    key: `taped:${enemy.radius}:${elite}`,
    // 비스듬히 놓이므로 조각이 실제로 뻗는 만큼만 잡는다.
    size: (half * 0.85 + wide) * 2 + 10,
    paint(brush) {
      for (const angle of angles) {
        brush.save();
        brush.rotate(angle);
        paintPiece(brush, half, wide);
        brush.restore();
      }
    },
  });
  scene.pen.globalAlpha = before;
  return true;
}
