/** 휘두르는 무기(자 · 줄자 · 삼각자)의 그림. */
import type { Branch, WeaponId } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import { tracePolygon, wobbledArc, wobbledLine } from './pen-shapes.ts';
import { fillRibbon, penSpots } from './pen-stroke.ts';
import type { Scene } from './scene.ts';
import { line } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';
import { drawTape } from './swing-tape.ts';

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

/** 색연필 움직임 선: [반지름의 배, 시작(지나간 각의 배), 굵기, 진하기의 배] */
const SWEEP_LINES = [
  [0.99, 0.02, 3, 3.6],
  [0.9, 0.34, 2.4, 2.6],
  [0.8, 0.16, 2, 2.2],
  [0.69, 0.5, 2.2, 2.4],
  [0.57, 0.3, 1.6, 1.8],
  [0.45, 0.6, 1.8, 2],
  [0.33, 0.42, 1.4, 1.6],
] as const;

/** 지나간 부채꼴: 옅게 문지른 면 위에 휙휙 그은 선. 끝(지금 자리) 쪽이 진하고 두껍다. */
function sweep(pen: Pen, swing: Swing, start: number, now: number, alpha: number): void {
  const rim = wobbledArc(swing.radius, start, now, 0);
  const center = { x: 0, y: 0 };
  pen.globalAlpha = alpha * 0.45;
  pen.fillStyle = COLOR.mine;
  pen.beginPath();
  tracePolygon(pen, [
    ...wobbledLine(center, rim[0], 0),
    ...rim,
    ...wobbledLine(rim[rim.length - 1], center, 0),
  ]);
  pen.fill();
  pen.fillStyle = grain(pen, COLOR.mine, 0.36);
  for (const [reach, from, width, strength] of SWEEP_LINES) {
    const arc = wobbledArc(swing.radius * reach, start + (now - start) * from, now, 1, 1.2, 5);
    const spots = penSpots(arc, { tail: width * 0.2, head: width });
    pen.globalAlpha = Math.min(1, alpha * strength);
    fillRibbon(pen, spots, 0, spots.length - 1);
  }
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

/** 결을 입혀 구운 자. 몸통의 한가운데가 그림의 한가운데다. */
function stampRuler(scene: Scene, style: 'ruler' | 'square', radius: number): void {
  const { pen, sprites } = scene;
  const length = Math.round(radius);
  const drop = style === 'square' ? length * 0.26 : 0;
  pen.translate(length / 2, drop);
  stamp(pen, sprites, {
    key: `swing:${style}:${length}`,
    size: length + 16,
    bend: bendOf(length),
    boil: { frame: boilFrame(scene), reach: length / 2 },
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
  if (swing.style === 'tape') {
    drawTape(pen, { radius: swing.radius, ratio, frame: boilFrame(scene) });
  } else if (swing.style !== 'plain') stampRuler(scene, swing.style, swing.radius);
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
