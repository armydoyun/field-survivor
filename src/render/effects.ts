import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { advanceLabels } from './labels.ts';
import type { Label } from './labels.ts';
import { LOOP_FX_TIME, advanceLoopFx, createLoopFx, splash } from './loopfx.ts';
import type { Ghost, LoopFx } from './loopfx.ts';
import { COLOR } from './palette.ts';
import { advanceParticles, burst } from './particles.ts';
import type { BurstSpec, Particle } from './particles.ts';
import { SWING_TIME, swingStyle } from './swings.ts';
import type { Swing } from './swings.ts';

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

/** 한 번 퍼지는 고리(레벨업, 보스) */
export interface Ring {
  x: number;
  y: number;
  radius: number;
  color: string;
  age: number;
  total: number;
}

const FLASH_TIME = 0.09;
const HURT_TIME = 0.35;
/** 올가미가 닫힐 때 화면이 살짝 물드는 시간 */
export const TINT_TIME = 0.16;
/** 피해 숫자는 이만큼까지만 띄운다. 그보다 많으면 읽히지도 않고 느려지기만 한다. */
const NUMBER_LIMIT = 60;
/** 크게 지웠다고 별 바탕을 까는 수 */
const BIG_LOOP = 5;

/** 규칙과 무관한 화면 연출의 상태. 실제 시간으로 흐른다. */
export interface Effects {
  clock: number;
  particles: Particle[];
  labels: Label[];
  loops: LoopFx[];
  swings: Swing[];
  rings: Ring[];
  /** 방금 맞은 적 id → 남은 번쩍임 시간 */
  flashes: Map<number, number>;
  /** 다친 뒤 남은 시간 비율(1 → 0) */
  hurt: number;
  /** 올가미로 화면이 물든 정도(남은 시간) */
  tint: number;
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
    rings: [],
    flashes: new Map(),
    hurt: 0,
    tint: 0,
    shake: 0,
  };
}

/** 이펙트를 줄이면 가루도 덜 뿌린다. */
function dust(fx: Effects, at: { x: number; y: number }, spec: BurstSpec, calm: boolean): void {
  const count = calm ? Math.ceil(spec.count * 0.35) : spec.count;
  burst(fx.particles, at, { ...spec, count });
}

function addLoop(
  fx: Effects,
  event: EventOf<'loop'>,
  events: readonly GameEvent[],
  calm: boolean,
): void {
  const ghosts: Ghost[] = [];
  for (const item of events) {
    if (item.type !== 'kill' || item.source !== 'loop') continue;
    const { x, y, radius, angle, enemy, target } = item;
    ghosts.push({ x, y, radius, angle, enemy, seed: target, wiped: false });
  }
  const loop = createLoopFx(event.points, ghosts, calm);
  fx.loops.push(loop);
  splash(loop, fx.particles);
  if (event.kills === 0) {
    fx.shake = Math.max(fx.shake, event.hits > 0 ? 3 : 1.5);
    return;
  }
  fx.shake = Math.min(12, 4 + event.kills * 0.8);
  if (!calm) fx.tint = TINT_TIME;
  const big = event.kills >= BIG_LOOP;
  fx.labels.push({
    x: (loop.left + loop.right) / 2,
    // 지워지는 모습을 가리지 않게 고리 위쪽에 띄운다.
    y: loop.top - (big ? 48 : 32),
    text: `${event.kills} 지움`,
    size: Math.min(64, 30 + event.kills * 4),
    color: COLOR.mine,
    age: 0,
    total: 1.2,
    badge: big && !calm,
  });
}

function addHit(fx: Effects, event: EventOf<'hit'>, settings: Settings): void {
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

/** 올가미로 지운 것은 지우개가 처리한다. 나머지는 여기서 흩어진다. */
function addKill(fx: Effects, event: EventOf<'kill'>, calm: boolean): void {
  const elite = event.rank !== 'normal';
  if (event.source === 'loop' && !elite) return;
  dust(fx, event, { count: elite ? 40 : 6, speed: elite ? 300 : 130, color: COLOR.ink }, calm);
  dust(fx, event, { count: elite ? 20 : 2, speed: 90, color: COLOR.inkSoft, shape: 'crumb' }, calm);
  if (!elite) return;
  const boss = event.rank === 'boss';
  const reach = event.radius * (boss ? 5 : 3.5);
  fx.rings.push({ x: event.x, y: event.y, radius: reach, color: COLOR.ink, age: 0, total: 0.6 });
  fx.shake = Math.max(fx.shake, boss ? 12 : 6);
}

function addPickup(fx: Effects, event: EventOf<'pickup'>, state: Readonly<GameState>): void {
  const { player } = state;
  if (event.kind === 'chest') {
    burst(fx.particles, event, { count: 30, speed: 220, color: COLOR.mine, shape: 'spark' });
    burst(fx.particles, event, { count: 20, speed: 160, color: COLOR.wood });
    fx.rings.push({ x: event.x, y: event.y, radius: 70, color: COLOR.mine, age: 0, total: 0.5 });
    return;
  }
  if (event.kind === 'star') {
    burst(fx.particles, event, { count: 14, speed: 180, color: COLOR.xp, shape: 'spark' });
    return;
  }
  // 올가미로 멀리서 먹은 경험치는 초록 가루로 알린다.
  if (Math.hypot(event.x - player.x, event.y - player.y) > player.radius * 3) {
    burst(fx.particles, event, { count: 5, speed: 150, color: COLOR.xp });
  }
}

/** 발사체가 아닌 휘두르기는 잠깐 남는 모양으로 그린다. */
function addFire(fx: Effects, event: EventOf<'fire'>, state: Readonly<GameState>): void {
  if (event.arc <= 0) return;
  const slot = state.weapons.find((item) => item.id === event.weapon);
  const style = swingStyle(event.weapon, slot?.evolution ?? null);
  const { angle, arc, radius } = event;
  fx.swings.push({ style, angle, arc, radius, age: 0 });
}

function addOther(fx: Effects, event: GameEvent, state: Readonly<GameState>): void {
  const { player } = state;
  if (event.type === 'hurt') {
    fx.hurt = 1;
    fx.shake = Math.max(fx.shake, 6);
    burst(fx.particles, player, { count: 12, speed: 160, color: COLOR.danger });
  }
  if (event.type === 'levelup') {
    const { x, y } = player;
    fx.rings.push({ x, y, radius: 90, color: COLOR.mine, age: 0, total: 0.55 });
  }
  if (event.type === 'boss' && event.phase === 'spawn') fx.shake = Math.max(fx.shake, 8);
}

export function consumeEvents(
  fx: Effects,
  events: readonly GameEvent[],
  state: Readonly<GameState>,
  settings: Settings,
): void {
  const calm = settings.reducedEffects;
  const erased = new Set<number>();
  for (const event of events) {
    if (event.type === 'kill' && event.source === 'loop') erased.add(event.target);
  }
  for (const event of events) {
    if (event.type === 'loop') addLoop(fx, event, events, calm);
    else if (event.type === 'hit') {
      fx.flashes.set(event.target, FLASH_TIME);
      // 올가미로 지운 적은 '몇 지움'이 대신 말한다. 버틴 적의 숫자만 띄운다.
      if (!erased.has(event.target)) addHit(fx, event, settings);
    } else if (event.type === 'kill') addKill(fx, event, calm);
    else if (event.type === 'pickup') addPickup(fx, event, state);
    else if (event.type === 'fire') addFire(fx, event, state);
    else addOther(fx, event, state);
  }
}

export function advanceEffects(fx: Effects, dt: number): void {
  fx.clock += dt;
  fx.particles = advanceParticles(fx.particles, dt);
  fx.labels = advanceLabels(fx.labels, dt);
  for (const loop of fx.loops) advanceLoopFx(loop, dt, fx.particles);
  fx.loops = fx.loops.filter((loop) => loop.age < LOOP_FX_TIME);
  for (const swing of fx.swings) swing.age += dt;
  fx.swings = fx.swings.filter((swing) => swing.age < SWING_TIME);
  for (const ring of fx.rings) ring.age += dt;
  fx.rings = fx.rings.filter((ring) => ring.age < ring.total);
  for (const [id, left] of fx.flashes) {
    if (left <= dt) fx.flashes.delete(id);
    else fx.flashes.set(id, left - dt);
  }
  fx.hurt = Math.max(0, fx.hurt - dt / HURT_TIME);
  fx.tint = Math.max(0, fx.tint - dt);
  fx.shake *= Math.exp(-13 * dt);
}
