import type { FoeId, Mark, Point } from '../sim/types.ts';
import { drawFoe } from './actors.ts';
import { COLOR } from './palette.ts';
import { burst } from './particles.ts';
import type { Particle } from './particles.ts';
import type { Scene } from './scene.ts';
import { polygonPath } from './sketch.ts';

/** 닫힘(번쩍) → 문지름(지우개가 왼쪽에서 오른쪽으로) → 사라짐 */
const SNAP = 0.12;
const SCRUB = 0.42;
const FADE = 0.35;
export const LOOP_FX_TIME = SNAP + SCRUB + FADE;

/** 지우개가 오르내리는 횟수 */
const STROKES = 6;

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
}

export function createLoopFx(points: Point[], ghosts: Ghost[]): LoopFx {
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
  };
}

function scrubRatio(fx: LoopFx): number {
  return Math.min(1, Math.max(0, (fx.age - SNAP) / SCRUB));
}

/** 지금 지우개가 있는 자리. 좌우로 나아가며 위아래로 오르내린다. */
function eraserAt(fx: LoopFx, ratio: number): Point {
  const wave = ratio * STROKES;
  const down = Math.floor(wave) % 2 === 0;
  const part = wave - Math.floor(wave);
  return {
    x: fx.left + (fx.right - fx.left) * ratio,
    y: fx.top + (fx.bottom - fx.top) * (down ? part : 1 - part),
  };
}

/** 지우개가 지나간 자리의 적을 가루로 만든다. */
export function advanceLoopFx(fx: LoopFx, dt: number, particles: Particle[]): void {
  fx.age += dt;
  const ratio = scrubRatio(fx);
  const front = fx.left + (fx.right - fx.left) * ratio;
  for (const ghost of fx.ghosts) {
    if (ghost.wiped || (ghost.x > front && ratio < 1)) continue;
    ghost.wiped = true;
    burst(particles, ghost, 9, 190, COLOR.ink);
    burst(particles, ghost, 5, 130, COLOR.mine);
  }
}

function drawScrub(scene: Scene, fx: LoopFx, ratio: number): void {
  const { pen } = scene;
  const steps = Math.ceil(ratio * STROKES * 8);
  pen.save();
  polygonPath(pen, fx.points);
  pen.clip();
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = (fx.right - fx.left) / STROKES + 34;
  pen.lineCap = 'round';
  pen.beginPath();
  for (let index = 0; index <= steps; index += 1) {
    const point = eraserAt(fx, Math.min(ratio, index / (STROKES * 8)));
    pen.lineTo(point.x, point.y);
  }
  pen.stroke();
  pen.restore();
}

function drawEraser(scene: Scene, fx: LoopFx, ratio: number): void {
  const { pen } = scene;
  const at = eraserAt(fx, ratio);
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(-0.5);
  pen.lineWidth = 2;
  pen.strokeStyle = COLOR.ink;
  pen.fillStyle = COLOR.paperBright;
  pen.beginPath();
  pen.roundRect(-22, -13, 44, 26, 5);
  pen.fill();
  pen.stroke();
  pen.fillStyle = COLOR.mine;
  pen.fillRect(-4, -12, 25, 24);
  pen.restore();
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
  pen.globalAlpha *= fx.age < SNAP ? 0.4 : 0.6;
  pen.fill();
  pen.restore();
  if (ratio >= 1) {
    pen.fillStyle = COLOR.paperBright;
    pen.fill();
  } else if (ratio > 0) drawScrub(scene, fx, ratio);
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
  pen.globalAlpha = 1 - fade;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 16 - 9 * snap;
  polygonPath(pen, fx.points);
  pen.stroke();
  pen.globalAlpha = 1;
  if (ratio > 0 && ratio < 1) drawEraser(scene, fx, ratio);
}
