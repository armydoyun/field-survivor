/** 적의 위험을 빨갛게 그린다: 예고 · 웅덩이 · 칼날 띠, 그리고 모든 위험의 테두리. */
import type { Hazard, Point } from '../sim/types.ts';
import { drawBullet } from './bullets.ts';
import { outlineDash } from './dash-warning.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { bandPath, disc, jitter, line, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';

function shapeReach(hazard: Hazard): number {
  return hazard.shape.type === 'circle' ? hazard.shape.radius : hazard.shape.length;
}

function shapePath(pen: Pen, at: Point, hazard: Hazard, scale = 1): void {
  const { shape } = hazard;
  if (shape.type === 'circle') disc(pen, at.x, at.y, shape.radius * scale);
  else bandPath(pen, at, shape.angle, shape.length * scale, shape.width);
}

/** 예고: 옅은 바탕이 차오른다. */
function drawCharging(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.12;
  shapePath(pen, at, hazard);
  pen.fill();
  pen.globalAlpha = 0.24;
  shapePath(pen, at, hazard, 1 - hazard.warn / hazard.warnTotal);
  pen.fill();
  pen.globalAlpha = 1;
}

/** 잉크 웅덩이: 가장자리가 일렁이고 방울이 올라온다. */
function drawPuddle(scene: Scene, hazard: Hazard, at: Point, radius: number): void {
  const { pen } = scene;
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.45;
  pen.save();
  pen.translate(at.x, at.y);
  wobblyCircle(pen, radius, 0.05, hazard.id + Math.floor(scene.clock * 4) * 0.13, 18);
  pen.fill();
  pen.fillStyle = COLOR.dangerDark;
  for (let bubble = 0; bubble < 4; bubble += 1) {
    const phase = (scene.clock * 0.8 + bubble * 0.27 + hazard.id * 0.11) % 1;
    const x = jitter(hazard.id + bubble) * radius * 0.6;
    const y = jitter(hazard.id + bubble + 9) * radius * 0.6;
    disc(pen, x, y, 2 + phase * radius * 0.08);
    pen.fill();
  }
  pen.restore();
  pen.globalAlpha = 1;
}

/** 칼날 띠: 빗금과 톱니 */
function drawBlades(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  const { shape } = hazard;
  if (shape.type !== 'band') return;
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(shape.angle);
  const half = shape.width / 2;
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.45;
  pen.fillRect(0, -half, shape.length, shape.width);
  pen.globalAlpha = 0.9;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(0, side * half);
    for (let x = 0; x < shape.length; x += 24) {
      pen.lineTo(x + 12, side * (half - Math.min(12, half * 0.5)));
      pen.lineTo(Math.min(shape.length, x + 24), side * half);
    }
    pen.fill();
  }
  pen.strokeStyle = COLOR.dangerDark;
  pen.lineWidth = 3;
  const slide = (scene.clock * 90) % 36;
  for (let x = slide; x < shape.length - half; x += 36) {
    line(pen, x, -half * 0.45, x + half * 0.6, half * 0.45);
  }
  pen.restore();
  pen.globalAlpha = 1;
}

function drawActive(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen } = scene;
  const { shape } = hazard;
  if (shape.type === 'band') {
    drawBlades(scene, hazard, at);
    return;
  }
  if (hazard.owner === 'spill') {
    drawPuddle(scene, hazard, at, shape.radius);
    return;
  }
  pen.fillStyle = COLOR.danger;
  pen.globalAlpha = 0.45;
  shapePath(pen, at, hazard);
  pen.fill();
  pen.globalAlpha = 1;
}

/** 적 아래에 깔리는 위험: 예고의 바탕, 웅덩이, 칼날 띠 */
export function drawHazardFloor(scene: Scene): void {
  for (const hazard of scene.state.hazards) {
    const at = between(hazard, scene.alpha);
    if (!isVisible(scene, at, shapeReach(hazard))) continue;
    if (hazard.warn > 0) drawCharging(scene, hazard, at);
    else if (!hazard.isBullet) drawActive(scene, hazard, at);
  }
}

/**
 * 모든 연출 위에 그리는 위험: 탄과 예고 테두리.
 * 적 300과 내 공격에 덮여도 어디가 아픈지는 보여야 한다.
 */
export function drawDangerTop(scene: Scene): void {
  const { pen, state } = scene;
  pen.strokeStyle = COLOR.danger;
  pen.lineWidth = 2;
  pen.setLineDash([9, 6]);
  for (const enemy of state.enemies) outlineDash(scene, enemy);
  for (const hazard of state.hazards) {
    if (hazard.isBullet && hazard.warn <= 0) continue;
    pen.setLineDash(hazard.warn > 0 ? [9, 6] : []);
    pen.lineWidth = hazard.warn > 0 && hazard.warn < 0.25 ? 4 : 2;
    shapePath(pen, between(hazard, scene.alpha), hazard);
    pen.stroke();
  }
  pen.setLineDash([]);
  for (const hazard of state.hazards) {
    if (!hazard.isBullet || hazard.warn > 0) continue;
    const at = between(hazard, scene.alpha);
    if (!isVisible(scene, at, shapeReach(hazard) + 8)) continue;
    if (hazard.shape.type === 'circle') drawBullet(scene, hazard, at, hazard.shape.radius);
    else drawActive(scene, hazard, at);
  }
}
