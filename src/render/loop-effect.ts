/** 올가미가 닫힌 뒤의 연출: 번쩍임 → 지우개 → 사라짐. */
import type { FoeId, Mark, Point } from '../sim/types.ts';
import { drawFoe } from './enemies.ts';
import { drawEraser, drawScrub, eraserAt } from './loop-eraser.ts';
import type { Ink } from './ink.ts';
import { hatchLines, strokeHatch } from './loop-hatch.ts';
import type { Hatch } from './loop-hatch.ts';
import { RIM_WIDTH, createRim, drawRim } from './loop-rim.ts';
import type { Rim } from './loop-rim.ts';
import { COLOR } from './palette.ts';
import { burst } from './particles.ts';
import { fillRibbon } from './pen-stroke.ts';
import type { Particle } from './particles.ts';
import type { Scene } from './scene.ts';
import { jitter, polygonPath } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 닫힘(번쩍) → 문지름(지우개가 왼쪽에서 오른쪽으로) → 사라짐 */
const SNAP = 0.14;
const SCRUB = 0.44;
const FADE = 0.4;
export const LOOP_FX_TIME = SNAP + SCRUB + FADE;
/** 다 지운 때. 이때부터 지운 자국이 남는다. */
export const LOOP_ERASED = SNAP + SCRUB;
/** 빗금이 기운 각도(rad). 덧그린 고리는 엇갈리게 긋는다. */
const LEAN = -0.8;
/** 닫힐 때 바깥으로 퍼지는 테두리의 시간 */
const RIPPLE_TIME = 0.42;

export interface Ghost extends Mark {
  enemy: FoeId;
  seed: number;
  wiped: boolean;
}

export interface LoopFx {
  points: Point[];
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** 안을 채운 빗금. 이펙트를 줄이면 비어 있다. */
  hatch: Hatch;
  rim: Rim;
  ghosts: Ghost[];
  kills: number;
  age: number;
  /** 이펙트를 줄였다. */
  calm: boolean;
  /** 닫힐 때의 선 색 */
  ink: Ink;
  /** 덧그린 두 번째 고리. 지우개 없이 옅게 지나간다. */
  light: boolean;
  /** 지우개 똥을 흘릴 때까지 쌓인 시간 */
  crumbs: number;
}

export function createLoopFx(
  points: Point[],
  ghosts: Ghost[],
  ink: Ink,
  { calm = false, light = false } = {},
): LoopFx {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    points,
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
    hatch: calm ? [] : hatchLines(points, light ? -LEAN : LEAN),
    rim: createRim(points),
    ghosts,
    kills: ghosts.length,
    age: 0,
    calm,
    ink,
    light,
    crumbs: 0,
  };
}

/** 고리가 닫히는 순간 테두리를 따라 튀는 잉크 */
export function splash(fx: LoopFx, particles: Particle[]): void {
  const step = Math.max(1, Math.floor(fx.points.length / (fx.calm ? 8 : 26)));
  for (let index = 0; index < fx.points.length; index += step) {
    burst(particles, fx.points[index], {
      count: 2,
      speed: 210,
      color: fx.ink.main,
      shape: 'dash',
      size: 2.6,
    });
  }
}

function scrubRatio(fx: LoopFx): number {
  return Math.min(1, Math.max(0, (fx.age - SNAP) / SCRUB));
}

/** 지우개가 지나간 자리의 적을 가루로 만든다. */
export function advanceLoopFx(fx: LoopFx, dt: number, particles: Particle[]): void {
  fx.age += dt;
  const ratio = scrubRatio(fx);
  const front = fx.left + (fx.right - fx.left) * ratio;
  const pieces = fx.calm ? 4 : 9;
  for (const ghost of fx.ghosts) {
    if (ghost.wiped || (ghost.x > front && ratio < 1)) continue;
    ghost.wiped = true;
    burst(particles, ghost, { count: pieces, speed: 190, color: COLOR.ink });
    burst(particles, ghost, { count: pieces / 2, speed: 130, color: fx.ink.main });
    if (!fx.calm) {
      burst(particles, ghost, { count: 3, speed: 90, color: COLOR.inkSoft, shape: 'crumb' });
    }
  }
  if (ratio <= 0 || ratio >= 1 || fx.calm || fx.light) return;
  fx.crumbs += dt;
  if (fx.crumbs < 0.03) return;
  fx.crumbs = 0;
  burst(particles, eraserAt(fx, ratio), {
    count: 2,
    speed: 80,
    color: COLOR.inkSoft,
    shape: 'crumb',
  });
}

/** 살짝 어긋난 두 번째 획. 손으로 두 번 덧그은 것처럼 보인다. */
function sketchPath(pen: Pen, points: readonly Point[], seed: number, spread: number): void {
  pen.beginPath();
  points.forEach((point, index) => {
    const x = point.x + jitter(seed + index) * spread;
    const y = point.y + jitter(seed + index + 97) * spread;
    pen.lineTo(x, y);
  });
  pen.closePath();
}

/** 닫히는 동안 빗금이 한쪽부터 그어지고, 곧 옅어진다. 이펙트를 줄이면 옅은 단색이다. */
function fillInside(pen: Pen, fx: LoopFx, shown: number): void {
  const color = fx.age < SNAP ? fx.ink.main : fx.ink.soft;
  const alpha = shown * (fx.light ? 0.5 : 1);
  pen.fillStyle = color;
  pen.globalAlpha = alpha * (fx.age < SNAP ? 0.16 : fx.calm ? 0.45 : 0.25);
  polygonPath(pen, fx.points);
  pen.fill();
  pen.strokeStyle = color;
  pen.globalAlpha = alpha * (fx.age < SNAP ? 0.6 : 0.85);
  strokeHatch(pen, fx.hatch, Math.min(1, fx.age / SNAP));
  pen.globalAlpha = shown;
}

/** 고리의 바탕. 적과 아이템보다 아래에 그린다. */
export function drawLoopFloor(scene: Scene, fx: LoopFx): void {
  const { pen } = scene;
  const ratio = scrubRatio(fx);
  const fade = Math.max(0, (fx.age - SNAP - SCRUB) / FADE);
  pen.globalAlpha = 1 - fade;
  // 다 지운 뒤 흰 바탕이 걷힐 때 빗금이 다시 비치지 않는다.
  if (fx.light || ratio < 1) fillInside(pen, fx, 1 - fade);
  polygonPath(pen, fx.points);
  if (fx.light) {
    pen.globalAlpha = 1;
    return;
  }
  if (ratio >= 1) {
    pen.fillStyle = COLOR.paperBright;
    pen.fill();
  } else if (ratio > 0) drawScrub(scene, fx, ratio);
  pen.globalAlpha = 1;
}

/** 안에서 바깥으로 한 번 퍼지는 테두리 */
function drawRipple(scene: Scene, fx: LoopFx): void {
  if (fx.calm || fx.kills === 0 || fx.age >= RIPPLE_TIME) return;
  const { pen } = scene;
  const progress = fx.age / RIPPLE_TIME;
  const grow = 1 + 0.28 * Math.sqrt(progress);
  const center = { x: (fx.left + fx.right) / 2, y: (fx.top + fx.bottom) / 2 };
  pen.save();
  pen.translate(center.x, center.y);
  pen.scale(grow, grow);
  pen.translate(-center.x, -center.y);
  pen.globalAlpha = 1 - progress;
  // 테두리의 볼펜 결 그대로 가늘게 퍼진다.
  const { spots } = fx.rim;
  pen.fillStyle = fx.ink.main;
  fillRibbon(pen, spots, 0, spots.length - 1, (6 * (1 - progress) + 1) / RIM_WIDTH);
  pen.restore();
}

/** 덧그린 고리의 테두리: 어긋나게 한 번 더 그은 점선 */
function drawSecondStroke(scene: Scene, fx: LoopFx, snap: number, fade: number): void {
  const { pen } = scene;
  pen.globalAlpha = 1 - fade;
  pen.strokeStyle = fx.ink.main;
  pen.lineWidth = 9 - 5 * snap;
  pen.setLineDash([22, 9]);
  sketchPath(pen, fx.points, 41, 5);
  pen.stroke();
  pen.setLineDash([]);
  pen.globalAlpha = 1;
}

/** 지워지는 적, 굵은 테두리, 지우개 */
export function drawLoopTop(scene: Scene, fx: LoopFx): void {
  const { pen } = scene;
  const ratio = scrubRatio(fx);
  const snap = Math.min(1, fx.age / SNAP);
  const fade = Math.min(1, Math.max(0, (fx.age - SNAP - SCRUB) / FADE));
  for (const ghost of fx.ghosts) {
    if (!ghost.wiped) drawFoe(scene, ghost.enemy, ghost, ghost.seed);
  }
  drawRipple(scene, fx);
  if (fx.light) {
    drawSecondStroke(scene, fx, snap, fade);
    return;
  }
  pen.globalAlpha = 1 - fade;
  drawRim(pen, fx.rim, fx.ink, snap);
  pen.globalAlpha = 1;
  if (ratio > 0 && ratio < 1) drawEraser(scene, fx, ratio);
}
