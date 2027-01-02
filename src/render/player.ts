/** 플레이어: 내 점에 겹치는 체력 · 무적 · 올가미 재사용 고리. */
import { loopCooldown } from '../sim/index.ts';
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { drawDot } from './dot.ts';
import { drawHealthBar } from './health-bar.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, traceStroke, wobbledArc } from './pen-shapes.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { drawMyStatuses } from './status/index.ts';

function drawHealth(scene: Scene, at: Point): void {
  const { state } = scene;
  const { hp, maxHp, radius } = state.player;
  const width = 42;
  const ratio = Math.max(0, hp / maxHp);
  const color = ratio < 0.3 ? COLOR.danger : COLOR.ink;
  const [left, top] = [at.x - width / 2, at.y + radius + 11];
  drawHealthBar(scene, { left, top, width, ratio, color, frame: boilFrame(scene) });
}

/** 올가미를 다시 쓸 때까지 차오르는 고리 */
function drawRecharge(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  const { cooldown } = state.trail;
  if (cooldown <= 0) return;
  const done = Math.max(0, 1 - cooldown / loopCooldown(state));
  const from = -Math.PI / 2;
  const radius = state.player.radius + 8;
  pen.save();
  pen.translate(at.x, at.y);
  pen.fillStyle = scene.ink.main;
  pen.beginPath();
  traceStroke(pen, wobbledArc(radius, from, from + done * Math.PI * 2, boilFrame(scene), 0.5), 3);
  pen.fill();
  pen.restore();
}

function drawGuard(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  pen.save();
  pen.translate(at.x, at.y);
  pen.globalAlpha = 0.5;
  pen.fillStyle = scene.ink.soft;
  pen.beginPath();
  const radius = state.player.radius + 12;
  tracePolygon(pen, wobbledArc(radius, 0, Math.PI * 2, boilFrame(scene)));
  pen.fill();
  pen.restore();
}

export function drawPlayer(scene: Scene): void {
  const { pen, state } = scene;
  const { player } = state;
  const at = between(player, scene.alpha);
  // 올가미의 무적은 깜빡이지 않는다. 다친 것처럼 보이기 때문이다. 대신 둘레에 옅은 막을 그린다.
  const guarded = state.trail.guard > 0;
  if (guarded) drawGuard(scene, at);
  // 상태의 표시는 다친 뒤에 몸이 깜빡여도 깜빡이지 않는다.
  drawMyStatuses(scene, at);
  const blinking = !guarded && player.invulnerable > 0 && Math.floor(scene.clock * 16) % 2 === 0;
  pen.globalAlpha = blinking ? 0.35 : 1;
  drawDot(scene, at);
  pen.globalAlpha = 1;
  drawRecharge(scene, at);
  drawHealth(scene, at);
}
