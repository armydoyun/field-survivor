import type { Enemy, Mark, FoeId, Point } from '../sim/types.ts';
import { LOOP } from '../data/rules.ts';
import { bandPath } from './field.ts';
import { foePainter } from './foes.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, wobblyCircle } from './sketch.ts';
import { stamp } from './sprites.ts';

const FRAMES = 3;
const FRAMES_PER_SECOND = 5;

/** 살아 있는 적과, 지워지는 중인 적의 잔상을 같은 그림으로 그린다. */
export function drawFoe(
  scene: Scene,
  id: FoeId,
  at: Mark,
  seed: number,
  ink: string = COLOR.ink,
): void {
  const { pen, sprites } = scene;
  const frame = Math.floor(scene.clock * FRAMES_PER_SECOND + seed) % FRAMES;
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(at.angle);
  // 왼쪽을 볼 때 뒤집힌 그림이 되지 않게 한다.
  if (Math.cos(at.angle) < 0) pen.scale(1, -1);
  const key = `foe:${id}:${at.radius}:${frame}:${ink}`;
  stamp(pen, sprites, key, at.radius * 2.6 + 6, (brush) =>
    foePainter(id)(brush, at.radius, frame, ink),
  );
  pen.restore();
}

/** 돌진 예고. 끝나는 순간에 맞춰 빨간 띠가 끝까지 찬다. */
function drawWarning(scene: Scene, enemy: Enemy, at: Point): void {
  const { warning } = enemy;
  if (!warning) return;
  const { pen } = scene;
  pen.fillStyle = COLOR.danger;
  pen.strokeStyle = COLOR.danger;
  pen.lineWidth = 1.5;
  bandPath(pen, at, warning.angle, warning.length, warning.width);
  pen.globalAlpha = 0.1;
  pen.fill();
  pen.globalAlpha = 0.6;
  pen.setLineDash([8, 6]);
  pen.stroke();
  pen.setLineDash([]);
  bandPath(pen, at, warning.angle, warning.length * warning.progress, warning.width);
  pen.globalAlpha = 0.28;
  pen.fill();
  pen.globalAlpha = 1;
}

function drawToughness(scene: Scene, enemy: Enemy, at: Point): void {
  if (enemy.rank === 'normal') return;
  const { pen } = scene;
  const width = enemy.radius * 2;
  const top = at.y - enemy.radius - 12;
  pen.fillStyle = COLOR.gridBold;
  pen.fillRect(at.x - width / 2, top, width, 5);
  pen.fillStyle = COLOR.ink;
  pen.fillRect(at.x - width / 2, top, (width * Math.max(0, enemy.hp)) / enemy.maxHp, 5);
}

export function drawEnemies(scene: Scene, flashes: ReadonlyMap<number, number>): void {
  const { state } = scene;
  for (const enemy of state.enemies) drawWarning(scene, enemy, between(enemy, scene.alpha));
  for (const enemy of state.enemies) {
    const at = between(enemy, scene.alpha);
    if (!isVisible(scene, at, enemy.radius * 2)) continue;
    const ink = flashes.has(enemy.id) ? COLOR.mine : COLOR.ink;
    drawFoe(scene, enemy.type, { ...at, radius: enemy.radius, angle: enemy.angle }, enemy.id, ink);
    drawToughness(scene, enemy, at);
  }
}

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
  const done = 1 - cooldown / LOOP.cooldown;
  pen.strokeStyle = COLOR.mineSoft;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(at.x, at.y, state.player.radius + 7, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2);
  pen.stroke();
}

function drawGuard(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  pen.globalAlpha = 0.5;
  pen.fillStyle = COLOR.mineSoft;
  disc(pen, at.x, at.y, state.player.radius + 12);
  pen.fill();
  pen.globalAlpha = 1;
}

export function drawPlayer(scene: Scene): void {
  const { pen, state, sprites } = scene;
  const { player } = state;
  const at = between(player, scene.alpha);
  // 올가미의 무적은 깜빡이지 않는다. 다친 것처럼 보이기 때문이다. 대신 둘레에 옅은 막을 그린다.
  const guarded = state.trail.cooldown > LOOP.cooldown - LOOP.invulnerable;
  if (guarded) drawGuard(scene, at);
  const blinking = !guarded && player.invulnerable > 0 && Math.floor(scene.clock * 16) % 2 === 0;
  drawRecharge(scene, at);
  pen.globalAlpha = blinking ? 0.35 : 1;
  pen.save();
  pen.translate(at.x, at.y);
  stamp(pen, sprites, 'player', player.radius * 2 + 12, (brush) => {
    brush.fillStyle = COLOR.mine;
    brush.strokeStyle = COLOR.paperBright;
    brush.lineWidth = 4;
    wobblyCircle(brush, player.radius, 0.05, 5);
    brush.stroke();
    brush.fill();
  });
  pen.restore();
  // 바라보는 쪽의 작은 점
  pen.fillStyle = COLOR.paperBright;
  disc(pen, at.x + player.facing.x * 4, at.y + player.facing.y * 4, 2.4);
  pen.fill();
  pen.globalAlpha = 1;
  drawHealth(scene, at);
}
