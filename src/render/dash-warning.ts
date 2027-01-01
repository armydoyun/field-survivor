/** 적의 몸에 붙은 돌진 예고. 언제나 빨갛다. */
import type { Enemy } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { dangerPath, fillDanger, placed } from './danger-shapes.ts';
import type { DangerShape } from './danger-shapes.ts';
import { COLOR } from './palette.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';

const bandOf = ({ angle, length, width }: NonNullable<Enemy['warning']>): DangerShape => ({
  type: 'band',
  angle,
  length,
  width,
});

/** 돌진 예고의 바탕. 끝나는 순간에 맞춰 빨간 띠가 끝까지 찬다. */
export function drawDashFloor(scene: Scene): void {
  const { pen } = scene;
  pen.fillStyle = COLOR.danger;
  for (const enemy of scene.state.enemies) {
    const { warning } = enemy;
    if (!warning) continue;
    const at = between(enemy, scene.alpha);
    const shape = bandOf(warning);
    pen.globalAlpha = 0.1;
    fillDanger(pen, at, shape);
    pen.globalAlpha = 0.26;
    fillDanger(pen, at, shape, warning.progress);
  }
  pen.globalAlpha = 1;
}

/** 돌진 예고의 테두리. 색은 부른 쪽이 정한다. */
export function outlineDash(scene: Scene, enemy: Enemy): void {
  const { pen } = scene;
  const { warning } = enemy;
  if (!warning) return;
  const shape = bandOf(warning);
  placed(pen, between(enemy, scene.alpha), shape, () => {
    const frame = boilFrame(scene, enemy.id);
    pen.fill(dangerPath(shape, frame, { width: 2, dashed: true }));
  });
}
