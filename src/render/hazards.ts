/** 적의 위험을 빨갛게 그린다: 예고 · 웅덩이 · 칼날 띠 · 부채, 그리고 모든 위험의 테두리. */
import type { Hazard, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { drawBullet } from './bullets.ts';
import { dangerPath, fillDanger, placed } from './danger-shapes.ts';
import { outlineDash } from './dash-warning.ts';
import { COLOR } from './palette.ts';
import { cachedPath } from './path-cache.ts';
import { tracePolygon, traceStroke, wobbledLine } from './pen-shapes.ts';
import { drawPuddle } from './puddle.ts';
import { drawRedCircle, drawUnderline } from './redpen-marks.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';

function shapeReach(hazard: Hazard): number {
  return hazard.shape.type === 'band' ? hazard.shape.length : hazard.shape.radius;
}

/** 예고: 옅은 바탕이 차오른다. */
function drawCharging(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.12;
  fillDanger(pen, at, hazard.shape);
  pen.globalAlpha = 0.24;
  fillDanger(pen, at, hazard.shape, 1 - hazard.warn / hazard.warnTotal);
  pen.globalAlpha = 1;
}

/** 톱니 한 줄: 띠의 가장자리에서 안으로 들쭉날쭉하다. */
function traceTeeth(
  pen: Path2D,
  { length, half, side }: { length: number; half: number; side: number },
  frame: number,
): void {
  const inner = side * (half - Math.min(12, half * 0.5));
  const outer = side * half;
  const tips = [{ x: 0, y: outer }];
  for (let x = 0; x < length; x += 24) {
    tips.push({ x: x + 12, y: inner }, { x: Math.min(length, x + 24), y: outer });
  }
  const zigzag = tips.slice(1).flatMap((to, index) => wobbledLine(tips[index], to, frame));
  const edge = wobbledLine({ x: length, y: outer }, { x: 0, y: outer }, frame);
  tracePolygon(pen, [...zigzag, ...edge]);
}

/** 칼날 띠: 빗금과 톱니 */
function drawBlades(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  const { shape } = hazard;
  if (shape.type !== 'band') return;
  const frame = boilFrame(scene, hazard.id);
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.45;
  fillDanger(pen, at, shape);
  const half = shape.width / 2;
  const name = `blade:${shape.length}:${shape.width}:${frame}`;
  const teeth = cachedPath(`${name}:teeth`, (path) => {
    for (const side of [-1, 1]) traceTeeth(path, { length: shape.length, half, side }, frame);
  });
  const blade = cachedPath(`${name}:edge`, (path) => {
    const to = { x: half * 0.6, y: half * 0.45 };
    traceStroke(path, wobbledLine({ x: 0, y: -half * 0.45 }, to, frame), 3);
  });
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(shape.angle);
  pen.globalAlpha = 0.9;
  pen.fill(teeth);
  pen.fillStyle = COLOR.dangerDark;
  const slide = (scene.clock * 90) % 36;
  pen.translate(slide, 0);
  for (let x = slide; x < shape.length - half; x += 36) {
    pen.fill(blade);
    pen.translate(36, 0);
  }
  pen.restore();
  pen.globalAlpha = 1;
}

function drawActive(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  const { shape } = hazard;
  if (shape.type === 'band') {
    if (hazard.attack === 'underline') drawUnderline(scene, hazard, at);
    else drawBlades(scene, hazard, at);
    return;
  }
  if (hazard.owner === 'spill') {
    drawPuddle(scene, at, shape.radius, hazard.id);
    return;
  }
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.45;
  fillDanger(pen, at, shape);
  pen.globalAlpha = 1;
}

/** 적 아래에 깔리는 위험: 예고의 바탕, 웅덩이, 칼날 띠 */
export function drawHazardFloor(scene: Scene): void {
  for (const hazard of scene.state.hazards) {
    // 동그라미는 덮이지 않게 통째로 위에 그린다.
    if (hazard.attack === 'circle') continue;
    const at = between(hazard, scene.alpha);
    if (!isVisible(scene, at, shapeReach(hazard))) continue;
    if (hazard.warn > 0) drawCharging(scene, hazard, at);
    else if (!hazard.isBullet) drawActive(scene, hazard, at);
  }
}

/** 테두리: 예고는 점선(터지기 직전에는 굵게), 켜진 것은 실선. */
function outline(scene: Scene, hazard: Hazard): void {
  const { pen } = scene;
  const warning = hazard.warn > 0;
  const width = warning && hazard.warn < 0.25 ? 4 : 2;
  pen.fillStyle = COLOR.danger;
  placed(pen, between(hazard, scene.alpha), hazard.shape, () => {
    const frame = boilFrame(scene, hazard.id);
    pen.fill(dangerPath(hazard.shape, frame, { width, dashed: warning }));
  });
}

/**
 * 모든 연출 위에 그리는 위험: 탄과 예고 테두리.
 * 적 300과 내 공격에 덮여도 어디가 아픈지는 보여야 한다.
 */
export function drawDangerTop(scene: Scene): void {
  const { pen, state } = scene;
  pen.fillStyle = COLOR.danger;
  for (const enemy of state.enemies) outlineDash(scene, enemy);
  for (const hazard of state.hazards) {
    if (hazard.isBullet && hazard.warn <= 0) continue;
    if (hazard.attack !== 'circle') outline(scene, hazard);
    else drawRedCircle(scene, hazard, between(hazard, scene.alpha));
  }
  for (const hazard of state.hazards) {
    if (!hazard.isBullet || hazard.warn > 0) continue;
    const at = between(hazard, scene.alpha);
    if (!isVisible(scene, at, shapeReach(hazard) + 8)) continue;
    if (hazard.shape.type === 'circle') drawBullet(scene, hazard, at, hazard.shape.radius);
    else drawActive(scene, hazard, at);
  }
}
