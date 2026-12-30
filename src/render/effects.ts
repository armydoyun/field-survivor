import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { LOOP_FX_TIME, advanceLoopFx, createLoopFx } from './loopfx.ts';
import type { Ghost, LoopFx } from './loopfx.ts';
import { COLOR } from './palette.ts';
import { advanceParticles, burst } from './particles.ts';
import type { Label, Particle } from './particles.ts';

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

/** 자처럼 한 번 휘두르는 공격 */
export interface Swing {
  angle: number;
  arc: number;
  radius: number;
  age: number;
}

export const SWING_TIME = 0.18;
const FLASH_TIME = 0.09;
const HURT_TIME = 0.35;
/** 피해 숫자는 이만큼까지만 띄운다. 그보다 많으면 읽히지도 않고 느려지기만 한다. */
const NUMBER_LIMIT = 60;

/** 규칙과 무관한 화면 연출의 상태. 실제 시간으로 흐른다. */
export interface Effects {
  clock: number;
  particles: Particle[];
  labels: Label[];
  loops: LoopFx[];
  swings: Swing[];
  /** 방금 맞은 적 id → 남은 번쩍임 시간 */
  flashes: Map<number, number>;
  /** 다친 뒤 남은 시간 비율(1 → 0) */
  hurt: number;
  /** 남은 흔들림 크기(px) */
  shake: number;
}

export function createEffects(): Effects {
  return {
    clock: 0,
    particles: [],
    labels: [],
    loops: [],
    swings: [],
    flashes: new Map(),
    hurt: 0,
    shake: 0,
  };
}

function addLoop(fx: Effects, event: EventOf<'loop'>, events: readonly GameEvent[]): void {
  const ghosts: Ghost[] = [];
  for (const item of events) {
    if (item.type !== 'kill' || item.source !== 'loop') continue;
    const { x, y, radius, angle, enemy, target } = item;
    ghosts.push({ x, y, radius, angle, enemy, seed: target, wiped: false });
  }
  const loop = createLoopFx(event.points, ghosts);
  fx.loops.push(loop);
  if (event.kills === 0) return;
  fx.shake = Math.min(9, 3 + event.kills);
  fx.labels.push({
    x: (loop.left + loop.right) / 2,
    // 지워지는 모습을 가리지 않게 고리 위쪽에 띄운다.
    y: loop.top - 30,
    text: `${event.kills} 지움`,
    size: Math.min(54, 26 + event.kills * 4),
    color: COLOR.mine,
    age: 0,
    total: 1.1,
  });
}

function addHit(fx: Effects, event: EventOf<'hit'>, settings: Settings): void {
  fx.flashes.set(event.target, FLASH_TIME);
  if (!settings.damageNumbers || fx.labels.length >= NUMBER_LIMIT) return;
  fx.labels.push({
    x: event.x + (Math.random() - 0.5) * 14,
    y: event.y - 16,
    text: String(Math.round(event.amount)),
    size: 14,
    color: event.source === 'loop' ? COLOR.mine : COLOR.inkSoft,
    age: 0,
    total: 0.5,
  });
}

/** 올가미로 멀리서 먹은 경험치는 초록 가루로 알린다. */
function addPickup(fx: Effects, event: EventOf<'pickup'>, state: Readonly<GameState>): void {
  const { player } = state;
  if (Math.hypot(event.x - player.x, event.y - player.y) > player.radius * 3) {
    burst(fx.particles, event, 6, 150, COLOR.xp);
  }
}

export function consumeEvents(
  fx: Effects,
  events: readonly GameEvent[],
  state: Readonly<GameState>,
  settings: Settings,
): void {
  const erased = new Set<number>();
  for (const event of events) {
    if (event.type === 'kill' && event.source === 'loop') erased.add(event.target);
  }
  for (const event of events) {
    if (event.type === 'loop') addLoop(fx, event, events);
    // 올가미로 지운 적은 '몇 지움'이 대신 말한다. 버틴 적의 숫자만 띄운다.
    if (event.type === 'hit' && !erased.has(event.target)) addHit(fx, event, settings);
    if (event.type === 'pickup') addPickup(fx, event, state);
    if (event.type === 'kill' && event.source !== 'loop') {
      burst(fx.particles, event, 7, 130, COLOR.ink);
    }
    if (event.type === 'fire' && event.arc > 0) {
      const { angle, arc, radius } = event;
      fx.swings.push({ angle, arc, radius, age: 0 });
    }
    if (event.type === 'hurt') {
      fx.hurt = 1;
      fx.shake = Math.max(fx.shake, 6);
    }
  }
}

export function advanceEffects(fx: Effects, dt: number): void {
  fx.clock += dt;
  fx.particles = advanceParticles(fx.particles, dt);
  for (const label of fx.labels) label.age += dt;
  fx.labels = fx.labels.filter((label) => label.age < label.total);
  for (const loop of fx.loops) advanceLoopFx(loop, dt, fx.particles);
  fx.loops = fx.loops.filter((loop) => loop.age < LOOP_FX_TIME);
  for (const swing of fx.swings) swing.age += dt;
  fx.swings = fx.swings.filter((swing) => swing.age < SWING_TIME);
  for (const [id, left] of fx.flashes) {
    if (left <= dt) fx.flashes.delete(id);
    else fx.flashes.set(id, left - dt);
  }
  fx.hurt = Math.max(0, fx.hurt - dt / HURT_TIME);
  fx.shake *= Math.exp(-14 * dt);
}
