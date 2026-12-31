/** 휘두르는 무기(자 · 줄자 · 삼각자)의 그림. */
import type { Branch, WeaponId } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import { fillRibbon, penSpots } from './pen-stroke.ts';
import type { Scene } from './scene.ts';
import { disc, line } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/** 자처럼 한 번 휘두르는 공격 */
export interface Swing {
  style: SwingStyle;
  angle: number;
  arc: number;
  radius: number;
  age: number;
}

/** ruler 자 · tape 줄자 · square 삼각자 · plain 모르는 무기 */
export type SwingStyle = 'ruler' | 'tape' | 'square' | 'plain';

export const SWING_TIME = 0.18;

export function swingStyle(weapon: WeaponId, evolution: Branch | null): SwingStyle {
  if (weapon !== 'ruler') return 'plain';
  if (evolution === 'A') return 'tape';
  return evolution === 'B' ? 'square' : 'ruler';
}

/** 지나간 부채꼴. 바깥 끝은 펜으로 그은 호다. */
function sweep(pen: Pen, swing: Swing, start: number, now: number, alpha: number): void {
  pen.globalAlpha = alpha;
  pen.fillStyle = COLOR.mine;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.arc(0, 0, swing.radius, start, now);
  pen.closePath();
  pen.fill();
  pen.globalAlpha = Math.min(1, alpha * 3.5);
  const steps = Math.max(2, Math.ceil(((now - start) * swing.radius) / 12));
  const rim = Array.from({ length: steps + 1 }, (_, index) => {
    const angle = start + ((now - start) * index) / steps;
    return { x: Math.cos(angle) * swing.radius, y: Math.sin(angle) * swing.radius };
  });
  const spots = penSpots(rim, { tail: 1, head: 3 });
  fillRibbon(pen, spots, 0, spots.length - 1);
  pen.globalAlpha = 1;
}

function ruler(pen: Pen, length: number): void {
  pen.fillStyle = COLOR.wood;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.rect(12, -6, length - 12, 12);
  pen.fill();
  pen.stroke();
  pen.beginPath();
  for (let mark = 18; mark < length; mark += 8) {
    pen.moveTo(mark, -6);
    pen.lineTo(mark, mark % 40 === 18 ? 1 : -2);
  }
  pen.stroke();
}

/** 삼각자: 가운데가 뚫린 직각삼각형 */
function square(pen: Pen, length: number): void {
  pen.fillStyle = COLOR.mineWash;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(12, 0);
  pen.lineTo(length, 0);
  pen.lineTo(12, length * 0.52);
  pen.closePath();
  pen.moveTo(length * 0.25, length * 0.08);
  pen.lineTo(length * 0.25, length * 0.26);
  pen.lineTo(length * 0.55, length * 0.08);
  pen.closePath();
  pen.fill('evenodd');
  pen.stroke();
  pen.beginPath();
  for (let mark = 24; mark < length - 8; mark += 10) {
    pen.moveTo(mark, 0);
    pen.lineTo(mark, 5);
  }
  pen.stroke();
}

/** 줄자: 낭창하게 휘며 뻗는 노란 띠와 끝의 쇠고리 */
function tape(pen: Pen, swing: Swing, ratio: number): void {
  const length = swing.radius * Math.min(1, 0.35 + ratio);
  const bend = (1 - ratio) * 0.5;
  const mid = { x: Math.cos(-bend) * length * 0.55, y: Math.sin(-bend) * length * 0.55 };
  for (const [width, color] of [
    [13, COLOR.ink],
    [10, COLOR.highlight],
  ] as const) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.lineCap = 'butt';
    pen.beginPath();
    pen.moveTo(10, 0);
    pen.quadraticCurveTo(mid.x, mid.y, length, 0);
    pen.stroke();
  }
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1.2;
  for (let step = 1; step < 16; step += 1) {
    const t = step / 16;
    const x = 10 * (1 - t) ** 2 + 2 * mid.x * t * (1 - t) + length * t * t;
    const y = 2 * mid.y * t * (1 - t);
    line(pen, x, y - 5, x, y);
  }
  pen.fillStyle = COLOR.steel;
  pen.beginPath();
  pen.rect(length - 3, -9, 6, 18);
  pen.fill();
  pen.stroke();
  pen.fillStyle = COLOR.mine;
  disc(pen, 10, 0, 7);
  pen.fill();
  pen.stroke();
}

/** 결을 입혀 구운 자. 몸통의 한가운데가 그림의 한가운데다. */
function stampRuler({ pen, sprites }: Scene, style: 'ruler' | 'square', radius: number): void {
  const length = Math.round(radius);
  const drop = style === 'square' ? length * 0.26 : 0;
  pen.translate(length / 2, drop);
  stamp(pen, sprites, {
    key: `swing:${style}:${length}`,
    size: length + 16,
    bend: bendOf(length),
    paint(brush) {
      brush.translate(-length / 2, -drop);
      if (style === 'square') square(brush, length);
      else ruler(brush, length);
    },
  });
}

function drawSwing(scene: Scene, swing: Swing): void {
  const { pen } = scene;
  const ratio = Math.min(1, swing.age / (SWING_TIME * 0.7));
  const start = swing.angle - swing.arc / 2;
  const now = start + swing.arc * ratio;
  const left = 1 - swing.age / SWING_TIME;
  pen.save();
  pen.translate(scene.camera.x, scene.camera.y);
  if (!scene.settings.reducedEffects) sweep(pen, swing, start, now, 0.14 * left + 0.04);
  pen.rotate(now);
  pen.globalAlpha = Math.min(1, left * 2.5);
  if (swing.style === 'tape') tape(pen, swing, ratio);
  else if (swing.style !== 'plain') stampRuler(scene, swing.style, swing.radius);
  else {
    pen.strokeStyle = COLOR.mine;
    pen.lineWidth = 4;
    line(pen, 12, 0, swing.radius, 0);
  }
  pen.restore();
}

export function drawSwings(scene: Scene, swings: readonly Swing[]): void {
  for (const swing of swings) drawSwing(scene, swing);
}
