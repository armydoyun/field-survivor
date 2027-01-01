/** 폭발의 그림: 옅게 문지른 색연필 빗금, 덜 닫힌 손그림 고리, 불규칙한 점. 뾰족한 모양은 없다. */
import type { Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, traceStroke, wobbledArc, wobbledLine } from './pen-shapes.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { TURN, jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/** 튀는 작은 점의 수 */
const DOTS = 7;
/** 문지른 빗금이 기운 각(rad), 줄 사이(px), 한 줄의 오르막 반(px) */
const LEAN = -0.75;
const ROW = 7;
const RISE = 5;
/** 흔들린 획이 피해 반지름을 넘지 않게 두는 여유(px) */
const MARGIN = 1.6;

/** 원 안을 색연필로 문지른 줄들. 줄 끝이 원 안에 있어 따로 자르지 않는다. 넓어서 구워 찍는다. */
function scribble(pen: Pen, radius: number, frame: number): void {
  const inner = radius - MARGIN - 1;
  pen.rotate(LEAN);
  pen.fillStyle = grain(pen, COLOR.mineSoft, 0.4);
  pen.beginPath();
  for (let index = 0, y = -inner + RISE + 1; y <= inner - RISE; index += 1, y += ROW) {
    const edge = Math.abs(y) + RISE;
    const half = Math.sqrt(inner * inner - edge * edge) * (0.9 + 0.1 * jitter(radius + index));
    const [from, to] = [
      { x: -half, y: y + RISE },
      { x: half, y: y - RISE },
    ];
    traceStroke(pen, wobbledLine(from, to, frame, 1, 9), 2.8);
  }
  pen.fill();
}

/** 덜 닫힌 고리 두 겹. 필압으로 굵어진 바깥 끝도 피해 반지름을 넘지 않는다. */
function rings(pen: Pen, radius: number, spread: number, thick: number, frame: number): void {
  const reach = Math.max(1, radius * spread - thick * 0.7 - MARGIN);
  pen.fillStyle = grain(pen, COLOR.mine, 0.34);
  pen.beginPath();
  traceStroke(pen, wobbledArc(reach, 0.3, TURN * 0.93, frame, 1.2, 7), thick);
  const second = wobbledArc(reach * 0.955, TURN * 0.62, TURN * 1.34, frame + 1, 1.4, 7);
  traceStroke(pen, second, thick * 0.5);
  pen.fill();
}

/** 고리 안쪽에 튀는 모난 데 없이 찌그러진 점들 */
function dots(pen: Pen, radius: number, spread: number, left: number, seed: number): void {
  pen.fillStyle = grain(pen, COLOR.mine, 0.3);
  pen.beginPath();
  for (let dot = 0; dot < DOTS; dot += 1) {
    const angle = ((dot + jitter(seed + dot) * 0.3) / DOTS) * TURN;
    const reach = radius * spread * (0.72 + jitter(dot + 5) * 0.08);
    const size = 1.5 + Math.min(4, radius * 0.045) * left;
    const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const corners = Array.from({ length: 9 }, (_, corner) => {
      const turn = (corner / 9) * TURN;
      const far = size * (1 + jitter(seed + dot * 7 + corner) * 0.4);
      return { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far };
    });
    tracePolygon(pen, corners);
  }
  pen.fill();
}

/** 폭발: 피해 범위만큼 옅게 문지르고, 고리가 그 끝까지 퍼지며 가늘어진다. */
export function drawBlast(scene: Scene, zone: Zone): void {
  const { pen } = scene;
  const { shape } = zone;
  if (shape.type !== 'circle') return;
  const { radius } = shape;
  const at = between(zone, scene.alpha);
  const progress = Math.min(1, Math.max(0, 1 - zone.life / zone.lifeTotal));
  const calm = scene.settings.reducedEffects;
  const strength = (1 - progress) * (calm ? 0.5 : 1);
  const frame = boilFrame(scene, zone.id);
  const spread = 0.4 + 0.6 * Math.sqrt(progress);
  pen.save();
  pen.translate(at.x, at.y);
  pen.globalAlpha = 0.5 * strength;
  const size = Math.round(radius);
  stamp(pen, scene.sprites, {
    key: `blast:${size}:${frame}`,
    size: size * 2 + 4,
    paint: (brush) => scribble(brush, size, frame),
  });
  pen.globalAlpha = 0.95 * strength;
  const thick = 1.5 + Math.min(8, radius * 0.12) * (1 - progress);
  rings(pen, radius, spread, thick, frame);
  if (!calm) {
    pen.globalAlpha = 1 - progress;
    dots(pen, radius, spread, 1 - progress, zone.id);
  }
  pen.restore();
  pen.globalAlpha = 1;
}
