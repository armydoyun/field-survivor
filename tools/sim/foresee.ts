/**
 * 봇의 눈. 정한 길로 걸으면 무엇에 부딪힐지 지금 보이는 것만으로 어림한다.
 *
 * 규칙을 그대로 돌려 보지 않는다. 사람이 '저것들은 나를 따라온다 · 저 줄은 곧 돌진한다'고 보는 만큼만
 * 안다: 적은 곧장 걸어오고, 예고선은 그 방향으로 튀어나오고, 빨간 바닥은 예고가 끝나면 아프다.
 */
import { PAIR, REST } from '../../src/data/enemies.ts';
import { LOOP, PLAYER } from '../../src/data/rules.ts';
import { closestOnSegment, touchesFan } from '../../src/sim/geometry.ts';
import { stemTip } from '../../src/sim/index.ts';
import { findLoop, trimTrail } from '../../src/sim/loop-geometry.ts';
import type { Enemy, GameState, Hazard, Input, Point } from '../../src/sim/types.ts';
import {
  dashOf,
  goesStraight,
  isLimp,
  isLit,
  isRiding,
  leapOf,
  moodAt,
  paceOf,
  pullAt,
} from './habits.ts';

export interface Leg {
  input: Input;
  /** 초 */
  time: number;
}

/** 어디로 걸을지 그때그때 정하는 길. null이면 끝난 것 */
export type Route = (x: number, y: number, time: number) => Leg | null;

/** 정해 둔 변을 차례로 걷는 길 */
export function along(legs: readonly Leg[]): Route {
  let index = 0;
  let left = legs[0]?.time ?? 0;
  return () => {
    while (left <= 1e-6) {
      index += 1;
      if (index >= legs.length) return null;
      left = legs[index].time;
    }
    const time = Math.min(DT, left);
    left -= DT;
    return { input: legs[index].input, time };
  };
}

/** 어림하는 간격(초) */
const DT = 0.1;
/** 이보다 먼 적은 보지 않는다. */
const SIGHT = 520;
const CROWD = 70;
/** 이만큼 안으로 스치면 부딪히지 않아도 아슬아슬하다고 친다. */
const CLOSE = 16;
/** 약한 적이라도 맞는 것은 싫다. 피해가 작다고 부딪히며 다니지 않게 한다. */
const HIT_COST = 9;

interface Ghost {
  enemy: Enemy;
  x: number;
  y: number;
  /** 걷거나 멈춰 있기만 하는 적이 다시 걷는 때(초). 돌진 · 뜀 · 패턴이 있으면 null */
  plain: number | null;
  /** 사서의 '정숙'으로 멈춰 있는 남은 시간(초). 그동안은 서 있고 닿아도 아프지 않다 */
  hush: number;
  /** 흘림 글씨가 내 선에 올라탔는가(탄 것은 빠르게 오고, 닫을 때 함께 맞는다) */
  rides: boolean;
}

/** 대부분의 적은 걷기만 한다. 길마다 수백 번 묻지 않게 한 번만 본다. */
function plainUntil(enemy: Enemy): number | null {
  if (enemy.wrap || enemy.type === 'clip' || enemy.type === 'staccato') return null;
  if (isLit(enemy)) return Infinity;
  if (isRiding(enemy)) return null;
  return Math.max(enemy.stun, enemy.phase === 'rest' ? enemy.timer : 0);
}

export interface Forecast {
  /** 맞을 것으로 보이는 피해 */
  cost: number;
  /** 아슬아슬하게 스친 만큼 */
  close: number;
  x: number;
  y: number;
  /** 여기까지 걸린 시간 */
  time: number;
  /** 처음 닫히는 고리. 이미 남아 있는 선에 먼저 닿으면 거기서 닫힌다. 안 닫히면 null */
  loop: Point[] | null;
  ghosts: Ghost[];
}

/** now는 판의 시각, time은 지금부터 지난 시간 */
function walk(ghost: Ghost, px: number, py: number, time: number, now: number): void {
  const { enemy } = ghost;
  if (time < ghost.hush) return;
  if (ghost.plain !== null) {
    if (time < ghost.plain) return;
    const reach = enemy.speed * DT;
    if (goesStraight(enemy)) {
      ghost.x += Math.cos(enemy.angle) * reach;
      ghost.y += Math.sin(enemy.angle) * reach;
      return;
    }
    const dx = px - ghost.x;
    const dy = py - ghost.y;
    const share = reach / (Math.sqrt(dx * dx + dy * dy) || 1);
    ghost.x += dx * share;
    ghost.y += dy * share;
    return;
  }
  const leap = leapOf(enemy, now);
  if (leap && time < leap.until) {
    if (time < leap.from) return;
    const share = Math.min(1, DT / Math.max(DT, leap.until - time + DT));
    ghost.x += (leap.to.x - ghost.x) * share;
    ghost.y += (leap.to.y - ghost.y) * share;
    return;
  }
  const mood = moodAt(enemy, time);
  if (mood === 'still') return;
  const dashes = mood === 'dash';
  const speed = dashes ? (dashOf(enemy)?.speed ?? 0) : paceOf(enemy);
  const angle =
    dashes || goesStraight(enemy) ? enemy.angle : Math.atan2(py - ghost.y, px - ghost.x);
  ghost.x += Math.cos(angle) * speed * DT;
  ghost.y += Math.sin(angle) * speed * DT;
}

/** 쌍음표의 보에 닿는가. 왼쪽 머리에서 한 번만 본다. */
function hitsBar(ghosts: readonly Ghost[], ghost: Ghost, x: number, y: number): boolean {
  const { enemy } = ghost;
  if (enemy.type !== 'pair' || enemy.memory.side > 0) return false;
  const mate = ghosts.find((other) => other.enemy.id === enemy.mate);
  if (!mate) return false;
  const bar = [stemTip(ghost, enemy.radius), stemTip(mate, mate.enemy.radius)];
  const near = closestOnSegment({ x, y }, bar[0], bar[1]);
  return Math.hypot(near.x - x, near.y - y) < PAIR.barWidth / 2 + PLAYER.radius;
}

function touchesTrail({ enemy, x, y }: Ghost, trail: readonly Point[]): boolean {
  return trail.some((point) => Math.hypot(point.x - x, point.y - y) <= enemy.radius);
}

/** 선에 올라탄 것은 그때부터 빠르게 온다. 선을 따라가는 길은 곧장 오는 것으로 어림한다. */
function board(ghost: Ghost): void {
  ghost.rides = true;
  ghost.plain = null;
  ghost.enemy = { ...ghost.enemy, memory: { ...ghost.enemy.memory, riding: 1 } };
}

/** 그 시각에 그 자리에 서 있으면 아픈가 */
function burns(hazard: Hazard, x: number, y: number, time: number): boolean {
  const since = time - hazard.warn;
  if (since < 0 || since > hazard.life) return false;
  const { shape } = hazard;
  if (shape.type === 'circle') {
    const dx = hazard.x + hazard.vx * since - x;
    const dy = hazard.y + hazard.vy * since - y;
    return dx * dx + dy * dy < (shape.radius + PLAYER.radius + 4) ** 2;
  }
  if (shape.type === 'fan') return touchesFan({ x, y }, PLAYER.radius + 4, hazard, shape);
  const dx = x - hazard.x;
  const dy = y - hazard.y;
  const along = dx * Math.cos(shape.angle) + dy * Math.sin(shape.angle);
  const off = Math.abs(dy * Math.cos(shape.angle) - dx * Math.sin(shape.angle));
  return along > 0 && along < shape.length && off < shape.width / 2 + PLAYER.radius + 4;
}

/** 가까운 것부터 CROWD마리 */
export function watch(state: GameState): Enemy[] {
  const { player } = state;
  const gap = (enemy: Enemy) => Math.hypot(enemy.x - player.x, enemy.y - player.y);
  return state.enemies
    .map((enemy) => ({ enemy, far: gap(enemy) }))
    .filter(({ far }) => far < SIGHT)
    .sort((a, b) => a.far - b.far)
    .slice(0, CROWD)
    .map(({ enemy }) => enemy);
}

/**
 * route대로 걸었을 때. cost가 limit를 넘으면 더 보지 않는다.
 * trail을 주면 선도 함께 그려 보고, 고리가 닫히는 순간 멈춘다.
 */
export function foresee(
  state: GameState,
  seen: readonly Enemy[],
  route: Route,
  limit = Infinity,
  trail: Point[] | null = null,
): Forecast {
  const ghosts = seen.map((enemy): Ghost => ({
    enemy,
    x: enemy.x,
    y: enemy.y,
    plain: plainUntil(enemy),
    hush: (enemy.memory.hushed ?? 0) - state.time,
    rides: isRiding(enemy),
  }));
  const writers = trail ? ghosts.filter(({ enemy }) => enemy.type === 'cursive') : [];
  const speed = PLAYER.speed * (1 + state.mods.speed);
  let { x, y } = state.player;
  let time = 0;
  let cost = 0;
  let close = 0;
  let safeUntil = state.player.invulnerable;
  const rests = trail ? ghosts.filter(({ enemy }) => enemy.type === 'rest') : [];
  const pullers = seen.filter((enemy) => enemy.type === 'shredder');
  for (let leg = route(x, y, time); leg; leg = route(x, y, time)) {
    const { input, time: dt } = leg;
    const size = Math.hypot(input.x, input.y) || 1;
    time += dt;
    x += (input.x / size) * speed * dt;
    y += (input.y / size) * speed * dt;
    for (const enemy of pullers) {
      const gap = Math.hypot(enemy.x - x, enemy.y - y) || 1;
      const pull = Math.min(gap, pullAt(enemy, time) * dt) / gap;
      x += (enemy.x - x) * pull;
      y += (enemy.y - y) * pull;
    }
    let pain = 0;
    for (const ghost of ghosts) {
      walk(ghost, x, y, time, state.time);
      const dx = ghost.x - x;
      const dy = ghost.y - y;
      if (time < ghost.hush) continue;
      const gap = Math.sqrt(dx * dx + dy * dy) - ghost.enemy.radius - PLAYER.radius;
      if (gap <= 0 && isLimp(ghost.enemy, time)) continue;
      if (gap <= 0 || hitsBar(ghosts, ghost, x, y)) pain = Math.max(pain, ghost.enemy.damage);
      else if (gap < CLOSE) close += 1 - gap / CLOSE;
    }
    for (const hazard of state.hazards) {
      if (burns(hazard, x, y, time)) pain = Math.max(pain, hazard.damage);
    }
    if (pain > 0 && time > safeUntil) {
      cost += Math.max(HIT_COST, pain);
      safeUntil = time + PLAYER.invulnerable;
    }
    if (cost > limit) return { cost, close, x, y, time, loop: null, ghosts };
    if (!trail) continue;
    const quiet = (ghost: Ghost) => Math.hypot(ghost.x - x, ghost.y - y) <= REST.quiet;
    if (rests.some(quiet)) trail.length = 0;
    trail.push({ x, y });
    trimTrail(trail, state.trail.maxLength);
    if (time < state.trail.cooldown) continue;
    for (const ghost of writers) {
      if (!ghost.rides && touchesTrail(ghost, trail)) board(ghost);
    }
    const found = findLoop(trail, LOOP.reach);
    if (found) return { cost, close, x, y, time, loop: found.points, ghosts };
  }
  return { cost, close, x, y, time, loop: null, ghosts };
}
