/** 적의 공격이 예고 · 시작된 순간 → 연출. 아픈 것은 빨강, 부스러기는 잉크 색이다. */
import { BANG } from '../data/enemies.ts';
import type { AttackEvent } from '../sim/types/events.ts';
import type { GameState } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import { COLOR } from './palette.ts';
import { burstCalm } from './particles.ts';

/** 오므라드는 예고 고리 */
function gather(fx: Effects, at: AttackEvent, radius: number, total: number): void {
  const { x, y } = at;
  fx.rings.push({ x, y, radius, color: COLOR.danger, age: 0, total, inward: true });
}

/** 칼날 띠의 길이와 폭은 아직 남아 있는 Hazard에서 읽는다. */
function slash(fx: Effects, event: AttackEvent, state: Readonly<GameState>): void {
  const hazard = state.hazards.find((item) => item.id === event.target);
  if (hazard?.shape.type !== 'band') return;
  const { length, width } = hazard.shape;
  const act = event.phase === 'act';
  fx.slashes.push({
    x: event.x,
    y: event.y,
    angle: event.angle,
    length,
    width: act ? width * 1.5 : width * 0.25,
    color: COLOR.danger,
    age: 0,
    total: act ? 0.3 : 0.25,
  });
  if (act) fx.shake = Math.max(fx.shake, 5);
}

function warn(fx: Effects, event: AttackEvent, state: Readonly<GameState>): void {
  if (event.attack === 'dash') gather(fx, event, 60, 0.35);
  else if (event.attack === 'puddle') gather(fx, event, 80, 0.4);
  else if (event.attack === 'suck') gather(fx, event, 150, 0.6);
  else if (event.attack === 'blade') slash(fx, event, state);
}

function act(fx: Effects, event: AttackEvent, state: Readonly<GameState>, calm: boolean): void {
  const { x, y, attack } = event;
  const ring = (radius: number, color: string) =>
    fx.rings.push({ x, y, radius, color, age: 0, total: 0.4 });
  if (attack === 'dash') {
    const dust = { count: 14, speed: 170, color: COLOR.inkSoft, shape: 'crumb' } as const;
    burstCalm(fx.particles, event, dust, calm);
  } else if (attack === 'scatter') {
    burstCalm(fx.particles, event, { count: 24, speed: 260, color: COLOR.inkSoft }, calm);
    ring(90, COLOR.ink);
  } else if (attack === 'puddle') {
    burstCalm(fx.particles, event, { count: 10, speed: 190, color: COLOR.danger }, calm);
  } else if (attack === 'blade') {
    burstCalm(fx.particles, event, { count: 12, speed: 220, color: COLOR.inkSoft }, calm);
    slash(fx, event, state);
  } else if (attack === 'summon') {
    burstCalm(fx.particles, event, { count: 18, speed: 210, color: COLOR.ink }, calm);
    ring(110, COLOR.ink);
  } else if (attack === 'burst') {
    // 느낌표가 터진다: 둥근 잉크 얼룩과 고리
    const { radius } = BANG;
    fx.inkMarks.push({ kind: 'blot', x, y, radius, age: 0, total: 0.9 });
    burstCalm(fx.particles, event, { count: 14, speed: 240, color: COLOR.danger }, calm);
    ring(radius, COLOR.danger);
    fx.shake = Math.max(fx.shake, 4);
  } else if (attack === 'beat') {
    burstCalm(fx.particles, event, { count: 14, speed: 300, color: COLOR.inkSoft }, calm);
    fx.shake = Math.max(fx.shake, 4);
  } else if (attack === 'hold') {
    // 감쌀 기회다. 위험이 아니므로 빨강을 쓰지 않는다. 파란 점선은 wrap-marks.ts가 그린다.
    ring(100, COLOR.inkSoft);
  } else if (attack === 'circle') {
    // 원이 닫혔다.
    burstCalm(fx.particles, event, { count: 20, speed: 280, color: COLOR.danger }, calm);
    fx.shake = Math.max(fx.shake, 5);
  } else if (attack === 'suck') {
    // 빨아들이는 그림은 적의 자세(pose)가 그린다. 여기서는 덜컥 한 번 흔든다.
    fx.shake = Math.max(fx.shake, 5);
  } else {
    const spark = { count: 4, speed: 90, color: COLOR.danger, shape: 'dash' } as const;
    burstCalm(fx.particles, event, spark, calm);
  }
}

export function addAttack(
  fx: Effects,
  event: AttackEvent,
  state: Readonly<GameState>,
  calm: boolean,
): void {
  if (event.phase === 'warn') warn(fx, event, state);
  else act(fx, event, state, calm);
}
