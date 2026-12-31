/** 형광펜 띠의 그림. */
import type { Branch, Zone } from '../sim/types.ts';
import { drawHighlight } from './highlighter.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { bandPath } from './sketch.ts';

/** 형광펜이 칠해지는 데 걸리는 시간 */
const PAINT_TIME = 0.12;

/** 형광펜 띠. 모든 것의 아래에 깔린다. */
export function drawStripe(scene: Scene, zone: Zone, evolution: Branch | null): void {
  const { pen } = scene;
  const { shape } = zone;
  if (shape.type !== 'band') return;
  const at = between(zone, scene.alpha);
  if (!isVisible(scene, at, shape.length + shape.width)) return;
  const painted = Math.min(1, (zone.lifeTotal - zone.life) / PAINT_TIME + 0.35);
  const fade = Math.min(1, zone.life * 3);
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(shape.angle);
  const { length, width } = shape;
  drawHighlight(pen, { length, width, drawn: painted, alpha: 0.46 * fade, seed: zone.id });
  pen.restore();
  if (evolution === 'B') {
    pen.globalAlpha = 0.8 * fade;
    pen.strokeStyle = COLOR.mine;
    pen.lineWidth = 2;
    pen.setLineDash([2, 12]);
    bandPath(pen, at, shape.angle, shape.length * painted, shape.width);
    pen.stroke();
    pen.setLineDash([]);
  }
  pen.globalAlpha = 1;
}
