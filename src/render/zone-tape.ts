/** 테이프의 그림: 반투명한 누런 종이테이프, 손으로 뜯은 완만한 끝. 줄자(swing-tape.ts)와는 다른 것이다. */
import type { Branch, Point, Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, wobbledLine } from './pen-shapes.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 풀려 나오는 데 걸리는 시간과 사라지기 전에 옅어지는 시간 */
const LAY_TIME = 0.16;
const FADE = 0.25;
/** 뜯긴 끝이 들쭉날쭉한 폭(px)과 한 굴곡의 길이 */
const TEAR = 2.6;
const BITE = 9;

/** 뜯긴 끝: x 자리에서 위아래로 완만하게 굽이친다. */
function torn(x: number, half: number, seed: number): Point[] {
  const steps = Math.max(4, Math.round((half * 2) / 3));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const y = -half + (index / steps) * half * 2;
    const wave = Math.sin((y / BITE) * Math.PI + seed) + jitter(seed + index) * 0.25;
    return { x: x + wave * TEAR, y };
  });
}

/** 아랫면: 옅은 누런 칠과 가는 테두리. 넓고 긴 띠라 면 하나와 선 하나로만 그린다. */
function body(pen: Pen, length: number, width: number, seed: number, frame: number): void {
  const half = width / 2;
  const edge = (y: number, from: number, to: number): Point[] =>
    wobbledLine({ x: from, y }, { x: to, y }, frame + seed, 0.5);
  const base = pen.globalAlpha;
  pen.beginPath();
  tracePolygon(pen, [
    ...edge(-half, 0, length),
    ...torn(length, half, seed + 2.3),
    ...edge(half, length, 0),
    ...torn(0, half, seed).toReversed(),
  ]);
  pen.globalAlpha = base * 0.52;
  pen.fillStyle = COLOR.tape;
  pen.fill();
  pen.globalAlpha = base * 0.7;
  pen.strokeStyle = COLOR.tape;
  pen.lineWidth = 1.1;
  pen.stroke();
  pen.globalAlpha = base;
}

/** 테이프 위의 결: 빛 한 줄. 양면테이프는 가운데의 흰 점선, 박스 테이프는 결 두 줄 */
function sheen(pen: Pen, length: number, width: number, evolution: Branch | null): void {
  const base = pen.globalAlpha;
  pen.strokeStyle = COLOR.paperBright;
  pen.globalAlpha = base * 0.75;
  pen.lineWidth = Math.max(1.6, width * 0.08);
  pen.beginPath();
  pen.moveTo(length * 0.1, -width * 0.24);
  pen.lineTo(length * 0.46, -width * 0.25);
  pen.moveTo(length * 0.52, -width * 0.25);
  pen.lineTo(length * 0.6, -width * 0.24);
  pen.stroke();
  if (evolution === 'A') {
    pen.lineWidth = 3;
    pen.setLineDash([7, 6]);
    pen.beginPath();
    pen.moveTo(6, width * 0.08);
    pen.lineTo(length - 6, width * 0.08);
    pen.stroke();
    pen.setLineDash([]);
  } else if (evolution === 'B') {
    pen.strokeStyle = COLOR.tape;
    pen.globalAlpha = base * 0.8;
    pen.lineWidth = 1.5;
    pen.beginPath();
    for (const y of [-width * 0.06, width * 0.22]) {
      pen.moveTo(8, y);
      pen.lineTo(length - 8, y);
    }
    pen.stroke();
  }
  pen.globalAlpha = base;
}

/** 바닥에 붙은 테이프. 모든 것의 아래에 깔린다. */
export function drawTapeStrip(scene: Scene, zone: Zone, evolution: Branch | null): void {
  const { pen } = scene;
  const { shape } = zone;
  if (shape.type !== 'band') return;
  const at = between(zone, scene.alpha);
  if (!isVisible(scene, at, shape.length + shape.width)) return;
  const calm = scene.settings.reducedEffects;
  const age = zone.lifeTotal - zone.life;
  const laid = calm ? 1 : Math.min(1, age / LAY_TIME + 0.2);
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(shape.angle);
  pen.globalAlpha = Math.min(1, zone.life / FADE);
  body(pen, shape.length * laid, shape.width, zone.id, boilFrame(scene, zone.id));
  sheen(pen, shape.length * laid, shape.width, evolution);
  pen.restore();
  pen.globalAlpha = 1;
}
