/** 형광펜 띠의 그림. */
import type { Branch, Point, Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { drawHighlight } from './highlighter.ts';
import { COLOR } from './palette.ts';
import { traceStroke, wobbledLine } from './pen-shapes.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';

/** 형광펜이 칠해지는 데 걸리는 시간 */
const PAINT_TIME = 0.12;

/** 삼색 형광펜의 점선 테: 띠의 네 변을 따라 짧은 획을 놓는다. (0, 0)에서 오른쪽을 본다. */
function dashedFrame(pen: Pen, length: number, width: number, frame: number): void {
  const half = width / 2;
  const corners: Point[] = [
    { x: 0, y: -half },
    { x: length, y: -half },
    { x: length, y: half },
    { x: 0, y: half },
  ];
  pen.beginPath();
  corners.forEach((from, index) => {
    const to = corners[(index + 1) % corners.length];
    const side = Math.hypot(to.x - from.x, to.y - from.y);
    for (let at = 0; at < side; at += 14) {
      const point = (d: number): Point => ({
        x: from.x + ((to.x - from.x) * d) / side,
        y: from.y + ((to.y - from.y) * d) / side,
      });
      // 토막마다 번갈아 살짝 휜다.
      const lean = (at / 14) % 2 === 0 ? 0.5 : -0.5;
      const [a, b] = [point(at), point(Math.min(side, at + 8))];
      const bend = { x: (a.x + b.x) / 2 + lean, y: (a.y + b.y) / 2 + lean };
      traceStroke(pen, wobbledLine(a, bend, frame).concat(wobbledLine(bend, b, frame)), 2.1);
    }
  });
  pen.fill();
}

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
  const frame = boilFrame(scene, zone.id);
  drawHighlight(pen, { length, width, drawn: painted, alpha: 0.46 * fade, seed: zone.id, frame });
  if (evolution === 'B') {
    pen.globalAlpha = 0.8 * fade;
    pen.fillStyle = grain(pen, COLOR.mine, 0.34);
    dashedFrame(pen, length * painted, width, frame);
  }
  pen.restore();
  pen.globalAlpha = 1;
}
