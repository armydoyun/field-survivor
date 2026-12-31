/** 적의 몸에 붙은 돌진 예고. 언제나 빨갛다. */
import type { Enemy } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { bandPath } from './sketch.ts';

/** 돌진 예고의 바탕. 끝나는 순간에 맞춰 빨간 띠가 끝까지 찬다. */
export function drawDashFloor(scene: Scene): void {
  const { pen } = scene;
  pen.fillStyle = COLOR.danger;
  for (const enemy of scene.state.enemies) {
    const { warning } = enemy;
    if (!warning) continue;
    const at = between(enemy, scene.alpha);
    pen.globalAlpha = 0.1;
    bandPath(pen, at, warning.angle, warning.length, warning.width);
    pen.fill();
    pen.globalAlpha = 0.26;
    bandPath(pen, at, warning.angle, warning.length * warning.progress, warning.width);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

/** 돌진 예고의 테두리. 색과 선 모양은 부른 쪽이 정한다. */
export function outlineDash(scene: Scene, enemy: Enemy): void {
  const { pen } = scene;
  const { warning } = enemy;
  if (!warning) return;
  const at = between(enemy, scene.alpha);
  bandPath(pen, at, warning.angle, warning.length, warning.width);
  pen.stroke();
}
