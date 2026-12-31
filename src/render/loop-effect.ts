/** 올가미가 닫힌 뒤의 연출: 번쩍임 → 지우개 → 사라짐. */
import type { FoeId, Mark, Point } from '../sim/types.ts';
import { drawFoe } from './enemies.ts';
import { drawEraser, drawScrub, eraserAt } from './eraser.ts';
import { COLOR } from './palette.ts';
import { burst } from './particles.ts';
import type { Particle } from './particles.ts';
import type { Scene } from './scene.ts';
import { jitter, polygonPath } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 닫힘(번쩍) → 문지름(지우개가 왼쪽에서 오른쪽으로) → 사라짐 */
const SNAP = 0.14;
const SCRUB = 0.44;
const FADE = 0.4;
export const LOOP_FX_TIME = SNAP + SCRUB + FADE;
/** 닫힐 때 바깥으로 퍼지는 테두리의 시간 */
const ECHO_TIME = 0.42;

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
  ghosts: Ghost[];
  kills: number;
  age: number;
  /** 이펙트를 줄였다. */
  calm: boolean;
  /** 지우개 똥을 흘릴 때까지 쌓인 시간 */
  crumbs: number;
}

export function createLoopFx(points: Point[], ghosts: Ghost[], calm = false): LoopFx {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    points,
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
    ghosts,
    kills: ghosts.length,
    age: 0,
    calm,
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
      color: COLOR.mine,
      shape: 'spark',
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
    burst(particles, ghost, { count: pieces / 2, speed: 130, color: COLOR.mine });
    if (!fx.calm) {
      burst(particles, ghost, { count: 3, speed: 90, color: COLOR.inkSoft, shape: 'crumb' });
    }
  }
  if (ratio <= 0 || ratio >= 1 || fx.calm) return;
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

/** 고리의 바탕. 적과 아이템보다 아래에 그린다. */
export function drawLoopFloor(scene: Scene, fx: LoopFx): void {
  const { pen } = scene;
  const ratio = scrubRatio(fx);
  const fade = Math.max(0, (fx.age - SNAP - SCRUB) / FADE);
  pen.globalAlpha = 1 - fade;
  polygonPath(pen, fx.points);
  pen.fillStyle = fx.age < SNAP ? COLOR.mine : COLOR.mineSoft;
  pen.save();
  pen.globalAlpha *= fx.age < SNAP ? 0.45 : 0.62;
  pen.fill();
  pen.restore();
  if (ratio >= 1) {
    pen.fillStyle = COLOR.paperBright;
    pen.fill();
  } else if (ratio > 0) drawScrub(scene, fx, ratio);
  pen.globalAlpha = 1;
}

/** 안에서 바깥으로 한 번 퍼지는 테두리 */
function drawEcho(scene: Scene, fx: LoopFx): void {
  if (fx.calm || fx.kills === 0 || fx.age >= ECHO_TIME) return;
  const { pen } = scene;
  const progress = fx.age / ECHO_TIME;
  const grow = 1 + 0.28 * Math.sqrt(progress);
  const center = { x: (fx.left + fx.right) / 2, y: (fx.top + fx.bottom) / 2 };
  pen.save();
  pen.translate(center.x, center.y);
  pen.scale(grow, grow);
  pen.translate(-center.x, -center.y);
  pen.globalAlpha = 1 - progress;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 6 * (1 - progress) + 1;
  polygonPath(pen, fx.points);
  pen.stroke();
  pen.restore();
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
  drawEcho(scene, fx);
  pen.globalAlpha = 1 - fade;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 20 - 12 * snap;
  polygonPath(pen, fx.points);
  pen.stroke();
  pen.lineWidth = 2.5;
  sketchPath(pen, fx.points, 5, 9);
  pen.stroke();
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2;
  polygonPath(pen, fx.points);
  pen.stroke();
  pen.globalAlpha = 1;
  if (ratio > 0 && ratio < 1) drawEraser(scene, fx, ratio);
}
