/** 적의 위험을 빨갛게 그린다: 탄 · 예고 · 웅덩이 · 칼날 띠 · 돌진 선. */
import type { Enemy, Hazard, Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { bandPath, disc, jitter, line, spikes, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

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

/** 탄 그림. 어두운 테와 밝은 둘레가 있어 잉크 낙서 속에서도 뜬다. */
function paintBullet(pen: Pen, owner: string, radius: number): void {
  pen.fillStyle = COLOR.paperBright;
  disc(pen, 0, 0, radius + 2.5);
  pen.fill();
  pen.fillStyle = COLOR.danger;
  pen.strokeStyle = COLOR.dangerDark;
  pen.lineWidth = 1.8;
  if (owner === 'crumple') spikes(pen, radius * 1.2, 0.68, 6, 7, 0.12);
  else if (owner === 'shredder') {
    pen.beginPath();
    pen.rect(-radius * 1.3, -radius * 0.65, radius * 2.6, radius * 1.3);
  } else if (owner === 'spill') wobblyCircle(pen, radius * 1.05, 0.18, 12, 8);
  else disc(pen, 0, 0, radius);
  pen.fill();
  pen.stroke();
  pen.fillStyle = COLOR.paperBright;
  disc(pen, -radius * 0.3, -radius * 0.3, Math.max(1, radius * 0.22));
  pen.fill();
}

function drawBullet(scene: Scene, hazard: Hazard, at: Point): void {
  const { pen, sprites } = scene;
  const { shape, owner } = hazard;
  if (shape.type !== 'circle') {
    drawActive(scene, hazard, at);
    return;
  }
  const radius = Math.round(shape.radius * 2) / 2;
  const turning = owner === 'crumple' || owner === 'spill';
  const angle = turning ? scene.clock * 6 + hazard.id : Math.atan2(hazard.vy, hazard.vx || 1e-6);
  blit(pen, sprites, at, {
    key: `bullet:${owner}:${radius}`,
    size: radius * 3 + 10,
    angle,
    paint: (brush) => paintBullet(brush, owner, radius),
  });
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

function outlineDash(scene: Scene, enemy: Enemy): void {
  const { pen } = scene;
  const { warning } = enemy;
  if (!warning) return;
  const at = between(enemy, scene.alpha);
  bandPath(pen, at, warning.angle, warning.length, warning.width);
  pen.stroke();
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
    if (isVisible(scene, at, shapeReach(hazard) + 8)) drawBullet(scene, hazard, at);
  }
}
