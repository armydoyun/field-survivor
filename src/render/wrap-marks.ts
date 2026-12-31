/** 보스의 감싸기 표시: 지금 감싸면 통하는 파란 점선 테두리, 걸려 있는 동안의 남은 시간. */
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
