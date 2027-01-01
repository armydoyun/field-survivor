/** 플레이어: 몸 · 체력 · 무적 · 올가미 재사용 고리. */
import { LOOP } from '../data/rules.ts';
import { loopCooldown } from '../sim/index.ts';
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { drawHealthBar } from './health-bar.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, traceStroke, wobbledArc } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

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

/** 조금씩 다른 그림 세 장을 번갈아 보여 준다. '이펙트 줄이기'면 멈춘다. 자리와 판정은 그대로다. */
/** 낙서 더미 속에서도 내 자리를 찾을 수 있게 흰 후광과 파란 테를 두른다. */
function drawBody(scene: Scene, radius: number): void {
  const { pen, sprites } = scene;
  const frame = boilFrame(scene);
  const bend = bendOf(radius + 9) / 2;
  const paint = (brush: Pen) => {
    brush.fillStyle = 'rgba(255, 253, 248, 0.85)';
    disc(brush, 0, 0, radius + 9);
    brush.fill();
    brush.strokeStyle = COLOR.mine;
    brush.lineWidth = 2.5;
    wobblyCircle(brush, radius + 9, 0.03, 9 + frame * 20, 16);
    brush.stroke();
    brush.fillStyle = COLOR.mine;
    brush.strokeStyle = COLOR.ink;
    brush.lineWidth = 2;
    wobblyCircle(brush, radius, 0.05, 5 + frame * 20);
    brush.fill();
    brush.stroke();
  };
  stamp(pen, sprites, { key: `player:${radius}:${frame}`, size: radius * 2 + 28, bend, paint });
}

/** 몸과 바라보는 쪽의 작은 점. 제목 화면의 그림도 쓴다. */
export function drawDot(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  const { radius, facing } = state.player;
  pen.save();
  pen.translate(at.x, at.y);
  drawBody(scene, radius);
  pen.restore();
  pen.fillStyle = COLOR.paperBright;
  disc(pen, at.x + facing.x * 4, at.y + facing.y * 4, 2.4);
  pen.fill();
}

export function drawPlayer(scene: Scene): void {
  const { pen, state } = scene;
  const { player } = state;
  const at = between(player, scene.alpha);
  // 올가미의 무적은 깜빡이지 않는다. 다친 것처럼 보이기 때문이다. 대신 둘레에 옅은 막을 그린다.
  const guarded = state.trail.cooldown > loopCooldown(state) - LOOP.invulnerable;
  if (guarded) drawGuard(scene, at);
  const blinking = !guarded && player.invulnerable > 0 && Math.floor(scene.clock * 16) % 2 === 0;
  pen.globalAlpha = blinking ? 0.35 : 1;
  drawDot(scene, at);
  pen.globalAlpha = 1;
  drawRecharge(scene, at);
  drawHealth(scene, at);
}
