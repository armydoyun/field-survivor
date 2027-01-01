/** 올가미가 지운 자리에 잠시 남는 것: 문질러진 회색 자국과 말린 지우개 가루(eraser-crumb.ts). 옅다. */
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { CRUMB_LINE, CRUMB_SHAPES, stampCrumb } from './eraser-crumb.ts';
import type { Scene } from './scene.ts';
import { TURN, jitter } from './sketch.ts';

/** 남아 있는 시간과 그중 옅어지는 시간(초) */
export const RESIDUE_TIME = 2.5;
const FADE = 1.3;
/** 동시에 남는 수 */
export const RESIDUE_LIMIT = 3;
/** 문지른 획의 수: 테두리의 점 이만큼마다 하나. 큰 고리에서도 이 수를 넘지 않는다. */
const POINTS_PER_SMEAR = 2.5;
const SMEAR_LIMIT = 64;
/** 획이 테두리에서 벗어나는 폭과 길이의 절반(px) */
const SPREAD = 9;
const HALF_LENGTH = 17;
/** 굵기가 다른 획을 겹쳐 고르지 않게 진해진다. [굵기, 진하기] */
const STROKES = [
  [6, 0.1],
  [3, 0.13],
  [9, 0.06],
] as const;
const SMEAR = '#5d6676';
/** 가루의 수 */
const CRUMBS = 20;

/** 문지른 획의 양 끝 */
type Smear = readonly [Point, Point];

export interface Residue {
  smears: Smear[];
  crumbs: Point[];
  age: number;
}

/** 테두리를 따라 짧게 오간 획들. 저마다 자리 · 길이 · 방향이 조금 어긋난다. */
function smearsOf(points: readonly Point[]): Smear[] {
  const count = Math.min(SMEAR_LIMIT, Math.ceil(points.length / POINTS_PER_SMEAR));
  return Array.from({ length: count }, (_, index) => {
    const at = Math.floor((index / count) * points.length);
    const [from, to] = [points[at], points[(at + 2) % points.length]];
    const angle = Math.atan2(to.y - from.y, to.x - from.x) + jitter(index + 0.2) * 0.22;
    const half = HALF_LENGTH * (1 + 0.45 * jitter(index + 0.7));
    const off = jitter(index + 0.4) * SPREAD;
    const x = from.x - Math.sin(angle) * off;
    const y = from.y + Math.cos(angle) * off;
    const [dx, dy] = [Math.cos(angle) * half, Math.sin(angle) * half];
    return [
      { x: x - dx, y: y - dy },
      { x: x + dx, y: y + dy },
    ];
  });
}

/** 가루는 테두리와 지운 적의 둘레에 흩어진다. */
export function createResidue(points: readonly Point[], erased: readonly Point[]): Residue {
  const crumbs = Array.from({ length: CRUMBS }, (_, index) => {
    const near = index % 2 === 0 && erased.length > 0 ? erased : points;
    const { x, y } = near[Math.floor((jitter(index + 0.3) * 0.5 + 0.5) * near.length)];
    return { x: x + jitter(index + 0.6) * 22, y: y + jitter(index + 0.9) * 22 };
  });
  return { smears: smearsOf(points), crumbs, age: 0 };
}

export function advanceResidues(residues: readonly Residue[], dt: number): Residue[] {
  for (const residue of residues) residue.age += dt;
  return residues.filter(({ age }) => age < RESIDUE_TIME).slice(-RESIDUE_LIMIT);
}

/** 가루: 구워 둔 조각 몇 가지를 돌려 찍고, 사이에 아주 작은 부스러기를 둔다. */
function drawBits(scene: Scene, crumbs: readonly Point[]): void {
  const { pen, sprites } = scene;
  const frame = boilFrame(scene);
  crumbs.forEach(({ x, y }, index) => {
    const angle = jitter(index + 40) * TURN;
    stampCrumb(pen, sprites, { x, y, angle, shape: index % CRUMB_SHAPES, frame });
  });
  pen.fillStyle = CRUMB_LINE;
  crumbs.forEach(({ x, y }, index) => {
    pen.fillRect(x + jitter(index + 50) * 12, y + jitter(index + 60) * 12, 1.8, 1.5);
  });
}

export function drawResidue(scene: Scene, { smears, crumbs, age }: Residue): void {
  const { pen } = scene;
  const left = Math.min(1, (RESIDUE_TIME - age) / FADE);
  pen.strokeStyle = SMEAR;
  STROKES.forEach(([width, alpha], kind) => {
    pen.globalAlpha = alpha * left;
    pen.lineWidth = width;
    pen.beginPath();
    smears.forEach(([from, to], index) => {
      if (index % STROKES.length !== kind) return;
      pen.moveTo(from.x, from.y);
      pen.lineTo(to.x, to.y);
    });
    pen.stroke();
  });
  pen.globalAlpha = 0.75 * left;
  drawBits(scene, crumbs);
  pen.globalAlpha = 1;
}
