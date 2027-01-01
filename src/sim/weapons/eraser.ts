/** 지우개: 적 탄이나 적에게 날아가 문지른다. 닿은 적 탄은 지워지고 적은 밀려난다. */
import { TICK } from '../../data/rules.ts';
import { ERASER } from '../../data/weapon-rules.ts';
import { isEntering } from '../entrance.ts';
import { distance, mix } from '../geometry.ts';
import type {
  Enemy,
  Point,
  SimContext,
  WeaponDef,
  WeaponSlot,
  WeaponStats,
  Zone,
} from '../types.ts';
import { emitFire } from './common.ts';

interface Target extends Point {
  id: number;
}

const rubbers = (ctx: SimContext): Zone[] =>
  ctx.state.zones.filter((zone) => zone.kind === 'eraser' && zone.life > 0);

/** 가까운 적 탄 먼저, 그다음 가까운 적. 다른 지우개가 노리는 것은 뺀다. */
function targets(ctx: SimContext, stats: Readonly<WeaponStats>): Target[] {
  const { player, hazards } = ctx.state;
  const taken = new Set(rubbers(ctx).map((zone) => zone.memory.target));
  const bullets = hazards
    .filter((item) => item.isBullet && item.warn <= 0 && distance(item, player) <= stats.range)
    .sort((a, b) => distance(a, player) - distance(b, player) || a.id - b.id);
  const enemies = ctx.nearest(player.x, player.y, stats.range, stats.count + taken.size);
  return [...bullets, ...enemies].filter((item) => !taken.has(item.id)).slice(0, stats.count);
}

function launch(ctx: SimContext, stats: Readonly<WeaponStats>, at: Point, target: number): Zone {
  const zone = ctx.addZone({
    weapon: 'eraser',
    kind: 'eraser',
    x: at.x,
    y: at.y,
    shape: { type: 'circle', radius: stats.radius },
    damage: stats.damage,
    life: ERASER.flight + stats.duration,
  });
  Object.assign(zone.memory, {
    target,
    rubbing: 0,
    sand: 0,
    flown: 0,
    duration: stats.duration,
    tick: stats.tick,
    push: stats.push,
    dust: stats.dust,
    speed: stats.speed,
  });
  return zone;
}

/** 모래 지우개: 하나가 사라지지 않고 남는다. */
function keepSand(ctx: SimContext, stats: Readonly<WeaponStats>): void {
  const { player } = ctx.state;
  let zone = rubbers(ctx).find((item) => item.memory.sand === 1);
  if (!zone) {
    zone = launch(ctx, stats, player, 0);
    zone.memory.sand = 1;
    emitFire(ctx, 'eraser', player, 0);
  }
  zone.life = 1;
  zone.damage = stats.damage;
  zone.shape = { type: 'circle', radius: stats.radius };
  zone.memory.range = stats.range;
}

const rankOf = (enemy: Enemy): number =>
  enemy.rank === 'boss' ? 2 : enemy.rank === 'elite' ? 1 : 0;

/** 지금 따라가는 적이 살아 있고 더 높은 적이 없으면 그대로, 아니면 가장 큰 적 */
function biggest(ctx: SimContext, zone: Zone): Enemy | undefined {
  const { player, enemies } = ctx.state;
  const around = enemies.filter(
    (item) => item.hp > 0 && !isEntering(item) && distance(item, player) <= zone.memory.range,
  );
  const best = around.sort(
    (a, b) => rankOf(b) - rankOf(a) || b.radius - a.radius || distance(a, zone) - distance(b, zone),
  )[0];
  const now = around.find((item) => item.id === zone.memory.target);
  return now && best && rankOf(now) >= rankOf(best) ? now : best;
}

/** from에서 to로 step만큼 */
function toward(zone: Zone, to: Point, step: number): void {
  const gap = distance(zone, to);
  const next = gap <= step ? to : mix(zone, to, step / gap);
  zone.x = next.x;
  zone.y = next.y;
}

function follow(ctx: SimContext, zone: Zone): void {
  const { player } = ctx.state;
  const enemy = biggest(ctx, zone);
  zone.memory.target = enemy?.id ?? 0;
  const angle = Math.atan2(zone.y - player.y, zone.x - player.x);
  const rest = {
    x: player.x + Math.cos(angle) * ERASER.rest,
    y: player.y + Math.sin(angle) * ERASER.rest,
  };
  toward(zone, enemy ?? rest, zone.memory.speed * TICK);
  const radius = zone.shape.type === 'circle' ? zone.shape.radius : 0;
  zone.memory.rubbing = enemy && distance(zone, enemy) <= radius ? 1 : 0;
}

/** 목표를 쫓아 날아가다 닿으면 문지르기 시작한다. 목표가 사라졌으면 마지막 자리로 */
function fly(ctx: SimContext, zone: Zone): void {
  const { state } = ctx;
  const { memory } = zone;
  const live =
    state.hazards.find((item) => item.id === memory.target) ??
    state.enemies.find((item) => item.id === memory.target);
  if (live) Object.assign(memory, { tx: live.x, ty: live.y });
  const goal = { x: memory.tx ?? zone.x, y: memory.ty ?? zone.y };
  toward(zone, goal, memory.speed * TICK);
  memory.flown += TICK;
  if (memory.flown < ERASER.flight && distance(zone, goal) > 0) return;
  memory.rubbing = 1;
  zone.life = memory.duration;
  zone.lifeTotal = memory.duration;
  if (memory.dust > 0) leaveCrumbs(ctx, zone);
}

function leaveCrumbs(ctx: SimContext, zone: Zone): void {
  ctx.addZone({
    weapon: 'eraser',
    kind: 'crumbs',
    x: zone.x,
    y: zone.y,
    shape: zone.shape,
    damage: ERASER.dustDamage * (1 + ctx.state.mods.damage),
    life: zone.memory.duration + zone.memory.dust,
  });
}

/** 원에 닿은 적 탄을 지운다. 예고 · 웅덩이 · 칼날 · 부채는 남는다. */
function wipeBullets(ctx: SimContext, zone: Zone, radius: number): void {
  const { state } = ctx;
  const caught = state.hazards.filter(
    ({ isBullet, warn, shape, x, y }) =>
      isBullet &&
      warn <= 0 &&
      shape.type === 'circle' &&
      distance(zone, { x, y }) <= radius + shape.radius,
  );
  if (caught.length === 0) return;
  state.hazards = state.hazards.filter((item) => !caught.includes(item));
  for (const { owner, x, y, vx, vy, shape } of caught) {
    const size = shape.type === 'circle' ? shape.radius : 0;
    ctx.emit({ type: 'erase', owner, x, y, radius: size, angle: Math.atan2(vy, vx) });
  }
}

function rub(ctx: SimContext, zone: Zone): void {
  const radius = zone.shape.type === 'circle' ? zone.shape.radius : 0;
  wipeBullets(ctx, zone, radius);
  if (zone.timer > 0) return;
  zone.timer = zone.memory.tick;
  const { player } = ctx.state;
  for (const enemy of ctx.near(zone.x, zone.y, radius)) {
    ctx.damage(enemy, zone.damage, 'eraser', { push: zone.memory.push, from: player });
  }
}

/** 가루가 겹쳐도 한 적은 한 간격에 한 번만 닳는다. */
function grind(ctx: SimContext, zone: Zone): void {
  if (zone.shape.type !== 'circle') return;
  const { time } = ctx.state;
  for (const enemy of ctx.near(zone.x, zone.y, zone.shape.radius)) {
    if ((enemy.memory.crumbs ?? 0) > time) continue;
    enemy.memory.crumbs = time + ERASER.dustTick;
    ctx.damage(enemy, zone.damage, 'eraser');
  }
}

export const eraser: WeaponDef = {
  id: 'eraser',
  update(ctx, slot: WeaponSlot, stats) {
    if (slot.evolution === 'B') {
      keepSand(ctx, stats);
      return;
    }
    if (slot.cooldown > 0) return;
    const found = targets(ctx, stats);
    if (found.length === 0) return;
    slot.cooldown = stats.interval;
    const { player } = ctx.state;
    for (const target of found) {
      Object.assign(launch(ctx, stats, player, target.id).memory, { tx: target.x, ty: target.y });
      emitFire(ctx, 'eraser', player, Math.atan2(target.y - player.y, target.x - player.x));
    }
  },
  updateZone(ctx, zone) {
    if (zone.kind === 'crumbs') grind(ctx, zone);
    if (zone.kind !== 'eraser') return;
    if (zone.memory.sand === 1) {
      follow(ctx, zone);
      if (zone.memory.rubbing === 1) rub(ctx, zone);
      else wipeBullets(ctx, zone, zone.shape.type === 'circle' ? zone.shape.radius : 0);
    } else if (zone.memory.rubbing === 1) rub(ctx, zone);
    else fly(ctx, zone);
  },
};
