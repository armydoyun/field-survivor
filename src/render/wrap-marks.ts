/** 감싸기 표시: 지금 감싸면 통하는 보스 · 웅덩이의 파란 점선과 그 예고, 걸려 있는 보스의 남은 시간. */
import { METRONOME, REDPEN } from '../data/bosses.ts';
import type { Enemy, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { traceRing, traceStroke, wobbledArc } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { TURN, star } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/** (0, 0)을 두른 획을 긋는다. 색은 부르는 쪽이 정한다. */
function ring(
  pen: Pen,
  at: Point,
  radius: number,
  line: { dash: number; gap: number; width: number; frame: number; phase?: number },
): void {
  pen.save();
  pen.translate(at.x, at.y);
  pen.beginPath();
  traceRing(pen, radius, line);
  pen.fill();
  pen.restore();
}

/** 선 색을 바꿔도 이 표시는 파랑이다(UPDATE-1.md 2절). */
function drawOpen(scene: Scene, at: Point, reach: number): void {
  const { pen } = scene;
  const pulse = scene.settings.reducedEffects ? 0 : Math.sin(scene.clock * 8) * 3;
  const frame = boilFrame(scene);
  const radius = reach + pulse;
  pen.fillStyle = COLOR.paperBright;
  ring(pen, at, radius, { dash: 0, gap: 0, width: 9, frame });
  pen.fillStyle = COLOR.mine;
  ring(pen, at, radius, { dash: 16, gap: 11, width: 4.5, frame, phase: scene.clock * 40 });
}

/** 겨누기 · 추를 기울이기를 마치면 통하는 보스와 그 시간 */
const LEAD_IN: Partial<Record<Enemy['type'], number>> = {
  metronome: METRONOME.holdWarn,
  redpen: REDPEN.aim,
};

/** 늘임표 · 동그라미가 오는 만큼(0 ~ 1). 왔을 때 감싸기가 통하지 않으면 예고하지 않는다. */
function restNear({ type, phase, timer, wrap }: Enemy): number {
  const lead = LEAD_IN[type];
  if (!lead || phase !== 'windup' || !wrap || wrap.cooldown > timer) return 0;
  return 1 - timer / lead;
}

/** 곧 통할 자리를 옅게 미리 두른다. 덧그리기의 미리 보기처럼 때가 가까울수록 진해진다. */
function drawComing(scene: Scene, at: Point, reach: number, near: number): void {
  const { pen } = scene;
  const frame = boilFrame(scene);
  pen.globalAlpha = 0.1 + 0.5 * near;
  pen.fillStyle = COLOR.mine;
  ring(pen, at, reach, { dash: 16, gap: 11, width: 2 + near, frame, phase: scene.clock * 40 });
  pen.globalAlpha = 1;
}

/**
 * 닦을 수 있는 웅덩이(예고 중인 것 포함)를 두른다. 닦기는 쏟아진 잉크가 살아 있을 때만 통한다.
 * 고리가 웅덩이 전체를 품어야 하므로 빨간 테두리 바깥에 두고, 여러 개가 함께 깔리므로 보스 것보다 가늘다.
 */
function drawWipeable(scene: Scene): void {
  const { pen, state } = scene;
  if (!state.enemies.some((enemy) => enemy.type === 'spill' && enemy.hp > 0)) return;
  pen.fillStyle = COLOR.mine;
  for (const hazard of state.hazards) {
    const { shape } = hazard;
    if (hazard.attack !== 'puddle' || shape.type !== 'circle') continue;
    const at = between(hazard, scene.alpha);
    if (!isVisible(scene, at, shape.radius + 10)) continue;
    const frame = boilFrame(scene, hazard.id);
    ring(pen, at, shape.radius + 7, { dash: 10, gap: 9, width: 2.5, frame });
  }
}

/** 머리 위를 도는 별 하나. 결을 입혀 구운 그림이다. */
function stampStar(scene: Scene, seed: number): void {
  const frame = boilFrame(scene, seed);
  stamp(scene.pen, scene.sprites, {
    key: 'wrap-star',
    size: 24,
    bend: bendOf(9),
    boil: { frame, reach: 9 },
    paint(brush) {
      brush.fillStyle = COLOR.highlight;
      brush.strokeStyle = COLOR.ink;
      brush.lineWidth = 1.5;
      star(brush, 9);
      brush.fill();
      brush.stroke();
    },
  });
}

/** 남은 만큼의 호와, 머리 위를 도는 별 */
function drawHeld(scene: Scene, enemy: Enemy, at: Point, reach: number): void {
  const { pen } = scene;
  const { held, heldTotal } = enemy.wrap!;
  const left = heldTotal > 0 ? held / heldTotal : 0;
  if (left > 0) {
    const from = -Math.PI / 2;
    const arc = wobbledArc(reach, from, from + TURN * left, boilFrame(scene));
    pen.save();
    pen.translate(at.x, at.y);
    for (const [width, color] of [
      [10, COLOR.paperBright],
      [5, COLOR.mine],
    ] as const) {
      pen.fillStyle = color;
      pen.beginPath();
      traceStroke(pen, arc, width);
      pen.fill();
    }
    pen.restore();
  }
  for (let index = 0; index < 3; index += 1) {
    const angle = scene.clock * 3 + (index / 3) * TURN;
    pen.save();
    pen.translate(at.x + Math.cos(angle) * enemy.radius * 0.7, at.y - enemy.radius * 0.9);
    pen.translate(0, Math.sin(angle) * 7);
    stampStar(scene, index);
    pen.restore();
  }
}

export function drawWrapMarks(scene: Scene): void {
  drawWipeable(scene);
  for (const enemy of scene.state.enemies) {
    const { wrap } = enemy;
    const near = restNear(enemy);
    if (!wrap || (!wrap.open && wrap.held <= 0 && near <= 0)) continue;
    const at = between(enemy, scene.alpha);
    const reach = enemy.radius + 20;
    if (!isVisible(scene, at, reach + 10)) continue;
    if (wrap.held > 0) drawHeld(scene, enemy, at, reach);
    else if (wrap.open) drawOpen(scene, at, reach);
    else drawComing(scene, at, reach, near);
  }
}
