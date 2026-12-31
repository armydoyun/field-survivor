import { LOOP, TICK } from '../../data/rules.ts';
import { damageEnemy, hpScale } from '../context.ts';
import { addPickup } from '../drops.ts';
import { distance, isInside, touchesPolygon } from '../geometry.ts';
import { findLoop, trimTrail } from '../loop.ts';
import type { GameState, Point } from '../types.ts';

/** 마지막 점은 언제나 머리다. 직전 점에서 충분히 멀어졌을 때만 점을 새로 남긴다. */
function extend(points: Point[], head: Point): void {
  const last = points[points.length - 1];
  const anchor = points[points.length - 2];
  if (anchor && distance(anchor, last) < LOOP.spacing) {
    last.x = head.x;
    last.y = head.y;
    return;
  }
  points.push({ x: head.x, y: head.y });
}

function baseDamage(state: GameState): number {
  const base = LOOP.damage + LOOP.damagePerLevel * state.player.level;
  return base * (1 + state.mods.loopDamage);
}

/** 일반 적과 정예가 받는 피해. 적 체력과 같은 시간 배율로 커져 끝까지 한 번에 지운다. */
export function loopDamage(state: GameState): number {
  return baseDamage(state) * hpScale(state.time);
}

/** 보스의 체력에는 시간 배율이 없으므로 올가미도 배율 없이 들어간다. */
export function loopBossDamage(state: GameState): number {
  return baseDamage(state) * LOOP.bossRate;
}

function eraseEnemies(state: GameState, loop: readonly Point[]): { hits: number; kills: number } {
  const [normal, boss] = [loopDamage(state), loopBossDamage(state)];
  let hits = 0;
  let kills = 0;
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || !touchesPolygon(enemy, enemy.radius, loop)) continue;
    const amount = enemy.rank === 'boss' ? boss : normal;
    damageEnemy(state, enemy, amount * (enemy.marked > 0 ? LOOP.markedRate : 1), 'loop');
    hits += 1;
    if (enemy.hp <= 0) kills += 1;
  }
  return { hits, kills };
}

function dropStar(state: GameState, loop: readonly Point[]): void {
  let x = 0;
  let y = 0;
  for (const point of loop) {
    x += point.x / loop.length;
    y += point.y / loop.length;
  }
  addPickup(state, 'star', x, y, LOOP.starXp);
}

/** 안의 적 탄을 없앤다. 자리는 이벤트에 남겨 화면이 지워지는 것을 보여 주게 한다. */
function eraseBullets(state: GameState, loop: readonly Point[]): number {
  const caught = state.hazards.filter((hazard) => hazard.isBullet && isInside(hazard, loop));
  if (caught.length === 0) return 0;
  state.hazards = state.hazards.filter((hazard) => !caught.includes(hazard));
  for (const { owner, x, y, vx, vy, shape } of caught) {
    const radius = shape.type === 'circle' ? shape.radius : shape.width / 2;
    state.events.push({ type: 'erase', owner, x, y, radius, angle: Math.atan2(vy, vx) });
  }
  return caught.length;
}

function closeLoop(state: GameState, loop: Point[]): void {
  const { stats, trail, player } = state;
  const { hits, kills } = eraseEnemies(state, loop);
  // 지운 적의 경험치는 죽음 정리에서 떨어지자마자 흡수된다.
  let absorbed = kills;
  for (const pickup of state.pickups) {
    if (pickup.kind === 'chest' || !touchesPolygon(pickup, pickup.radius, loop)) continue;
    pickup.absorbed = true;
    absorbed += 1;
  }
  const erased = eraseBullets(state, loop);
  if (kills >= LOOP.starKills) dropStar(state, loop);

  player.invulnerable = Math.max(player.invulnerable, LOOP.invulnerable);
  stats.loops += 1;
  stats.loopKills += kills;
  stats.loopBest = Math.max(stats.loopBest, kills);
  trail.points = [{ x: player.x, y: player.y }];
  trail.length = 0;
  trail.cooldown = LOOP.cooldown;
  state.events.push({ type: 'loop', points: loop, kills, hits, absorbed, erased });
}

export function updateTrail(state: GameState): void {
  const { trail, player } = state;
  trail.cooldown = Math.max(0, trail.cooldown - TICK);
  trail.maxLength = LOOP.length * (1 + state.mods.trail);
  // 키를 놓고 있어도 끌려가면 선이 따라온다.
  const dragged = player.x !== player.px || player.y !== player.py;
  if (!player.moving && !dragged) {
    trail.length = trimTrail(trail.points, Math.max(0, trail.length - LOOP.idleShrink * TICK));
    return;
  }
  extend(trail.points, player);
  trail.length = trimTrail(trail.points, trail.maxLength);
  if (trail.cooldown > 0) return;
  const loop = findLoop(trail.points, LOOP.reach);
  if (loop) closeLoop(state, loop.points);
}
