/** 플레이어: 몸 · 체력 · 무적 · 올가미 재사용 고리. */
import { LOOP } from '../data/rules.ts';
import { loopCooldown } from '../sim/index.ts';
import type { Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

function drawHealth(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  const { hp, maxHp, radius } = state.player;
  const width = 42;
  const [left, top] = [at.x - width / 2, at.y + radius + 11];
  const ratio = hp / maxHp;
  pen.fillStyle = COLOR.paperBright;
  pen.fillRect(left, top, width, 5);
  pen.fillStyle = ratio < 0.3 ? COLOR.danger : COLOR.ink;
  pen.fillRect(left, top, width * ratio, 5);
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1;
  pen.strokeRect(left, top, width, 5);
}

/** 올가미를 다시 쓸 때까지 차오르는 고리 */
function drawRecharge(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  const { cooldown } = state.trail;
  if (cooldown <= 0) return;
  const done = Math.max(0, 1 - cooldown / loopCooldown(state));
  pen.strokeStyle = scene.ink.main;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(at.x, at.y, state.player.radius + 8, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2);
  pen.stroke();
}

function drawGuard(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  pen.globalAlpha = 0.5;
  pen.fillStyle = scene.ink.soft;
  disc(pen, at.x, at.y, state.player.radius + 12);
  pen.fill();
  pen.globalAlpha = 1;
}

/** 조금씩 다른 그림 세 장을 번갈아 보여 준다. '이펙트 줄이기'면 멈춘다. 자리와 판정은 그대로다. */
const FRAMES = 3;
const FRAMES_PER_SECOND = 5;

function boilFrame({ clock, settings }: Scene): number {
  return settings.reducedEffects ? 0 : Math.floor(clock * FRAMES_PER_SECOND) % FRAMES;
}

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
