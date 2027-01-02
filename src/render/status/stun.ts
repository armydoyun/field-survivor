/** 멈칫: 몸에 박힌 스테이플러 심 */
import type { Point } from '../../sim/types.ts';
import { COLOR } from '../palette.ts';
import type { Scene } from '../scene.ts';
import { line } from '../sketch.ts';
import { blit } from '../sprites.ts';

export function drawStapled(scene: Scene, at: Point, radius: number): void {
  const top = { x: at.x, y: at.y - radius * 0.6 };
  blit(scene.pen, scene.sprites, top, {
    key: 'stuck',
    size: 22,
    angle: 0.35,
    paint(brush) {
      for (const [width, color] of [
        [4.5, COLOR.paperBright],
        [2.4, COLOR.mine],
      ] as const) {
        brush.strokeStyle = color;
        brush.lineWidth = width;
        line(brush, -6, -3, 6, -3);
        line(brush, -6, -3, -6, 4);
        line(brush, 6, -3, 6, 4);
      }
    },
  });
}
