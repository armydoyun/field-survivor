/** 감싸기 표시: 지금 감싸면 통하는 보스 · 웅덩이의 파란 점선, 걸려 있는 보스의 남은 시간. */
import type { Enemy, Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { TURN, disc, star } from './sketch.ts';

/** 선 색을 바꿔도 이 표시는 파랑이다(UPDATE-1.md 2절). */
function drawOpen(scene: Scene, at: Point, reach: number): void {
  const { pen } = scene;
  const pulse = scene.settings.reducedEffects ? 0 : Math.sin(scene.clock * 8) * 3;
  disc(pen, at.x, at.y, reach + pulse);
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 9;
  pen.stroke();
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 4.5;
  pen.setLineDash([16, 11]);
  pen.lineDashOffset = -scene.clock * 40;
  pen.stroke();
  pen.setLineDash([]);
  pen.lineDashOffset = 0;
}

/**
 * 닦을 수 있는 웅덩이(예고 중인 것 포함)를 두른다. 닦기는 쏟아진 잉크가 살아 있을 때만 통한다.
 * 고리가 웅덩이 전체를 품어야 하므로 빨간 테두리 바깥에 두고, 여러 개가 함께 깔리므로 보스 것보다 가늘다.
 */
function drawWipeable(scene: Scene): void {
  const { pen, state } = scene;
  if (!state.enemies.some((enemy) => enemy.type === 'spill' && enemy.hp > 0)) return;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2.5;
  pen.setLineDash([10, 9]);
  for (const hazard of state.hazards) {
    const { shape } = hazard;
    if (hazard.attack !== 'puddle' || shape.type !== 'circle') continue;
    const at = between(hazard, scene.alpha);
    if (!isVisible(scene, at, shape.radius + 10)) continue;
    disc(pen, at.x, at.y, shape.radius + 7);
    pen.stroke();
  }
  pen.setLineDash([]);
}

/** 남은 만큼의 호와, 머리 위를 도는 별 */
function drawHeld(scene: Scene, enemy: Enemy, at: Point, reach: number): void {
  const { pen } = scene;
  const { held, heldTotal } = enemy.wrap!;
  const left = heldTotal > 0 ? held / heldTotal : 0;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 10;
  pen.beginPath();
  pen.arc(at.x, at.y, reach, -Math.PI / 2, -Math.PI / 2 + TURN * left);
  pen.stroke();
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 5;
  pen.stroke();
  for (let index = 0; index < 3; index += 1) {
    const angle = scene.clock * 3 + (index / 3) * TURN;
    pen.save();
    pen.translate(at.x + Math.cos(angle) * enemy.radius * 0.7, at.y - enemy.radius * 0.9);
    pen.translate(0, Math.sin(angle) * 7);
    pen.fillStyle = COLOR.highlight;
    pen.strokeStyle = COLOR.ink;
    pen.lineWidth = 1.5;
    star(pen, 9);
    pen.fill();
    pen.stroke();
    pen.restore();
  }
}

export function drawWrapMarks(scene: Scene): void {
  drawWipeable(scene);
  for (const enemy of scene.state.enemies) {
    const { wrap } = enemy;
    if (!wrap || (!wrap.open && wrap.held <= 0)) continue;
    const at = between(enemy, scene.alpha);
    const reach = enemy.radius + 20;
    if (!isVisible(scene, at, reach + 10)) continue;
    if (wrap.held > 0) drawHeld(scene, enemy, at, reach);
    else drawOpen(scene, at, reach);
  }
}
