/** 형광펜: 바닥에 띠를 칠한다. */
import { MARKER } from '../../data/weapon-rules.ts';
import { TICK } from '../../data/rules.ts';
import { angleBetween, closestOnSegment, distance } from '../geometry.ts';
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

/** 가까운 적 중 둘레에 많이 모인 순서 */
function crowds(ctx: SimContext, range: number): Enemy[] {
  const { player } = ctx.state;
  return ctx
    .nearest(player.x, player.y, range, MARKER.candidates)
    .map((enemy) => ({ enemy, size: ctx.near(enemy.x, enemy.y, MARKER.crowd).length }))
    .sort((a, b) => b.size - a.size)
    .map((item) => item.enemy);
}

/** 플레이어에게서 그쪽으로 긋는다. 무리가 띠보다 멀면 띠의 가운데가 무리에 닿게 옮긴다. */
function paint(ctx: SimContext, stats: Readonly<WeaponStats>, angle: number, reach: number): void {
  const { player } = ctx.state;
  const skip = reach > stats.length ? reach - stats.length / 2 : 0;
  const zone = ctx.addZone({
    weapon: 'marker',
    kind: 'stripe',
    x: player.x + Math.cos(angle) * skip,
    y: player.y + Math.sin(angle) * skip,
    shape: { type: 'band', angle, length: stats.length, width: stats.width },
    damage: stats.damage,
    life: stats.duration,
  });
  Object.assign(zone.memory, { tick: stats.tick, mark: stats.mark });
  emitFire(ctx, 'marker', player, angle);
}

/** 서로 다른 무리를 고른다. 모자라면 남은 방향을 고르게 나눈다. */
function stripes(ctx: SimContext, stats: Readonly<WeaponStats>, targets: readonly Enemy[]): void {
  const { player } = ctx.state;
  const angles: number[] = [];
  for (const enemy of targets) {
    if (angles.length >= stats.count) break;
    const angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    if (angles.some((other) => angleBetween(angle, other) < MARKER.apart)) continue;
    angles.push(angle);
    paint(ctx, stats, angle, distance(player, enemy));
  }
  const first = angles[0];
  for (let index = angles.length; index < stats.count; index += 1) {
    paint(ctx, stats, first + (index * Math.PI * 2) / stats.count, 0);
  }
}

/** 잉크 선 위의 점을 일정한 간격으로 */
function along(points: readonly Point[]): Point[] {
  const picked = [points[points.length - 1]];
  let walked = 0;
  for (let index = points.length - 2; index >= 0; index -= 1) {
    walked += distance(points[index], points[index + 1]);
    if (walked < MARKER.inkStep) continue;
    walked = 0;
    picked.push(points[index]);
  }
  return picked;
}

/** 굵은 마커: 내 잉크 선에 닿은 적도 아프다. */
function ink(ctx: SimContext, slot: WeaponSlot, stats: Readonly<WeaponStats>): void {
  const { memory } = slot;
  memory.ink = Math.max(0, (memory.ink ?? 0) - TICK);
  if (memory.ink > 0) return;
  memory.ink = stats.tick;
  const touched = new Set<Enemy>();
  for (const point of along(ctx.state.trail.points)) {
    for (const enemy of ctx.near(point.x, point.y, MARKER.inkWidth / 2)) touched.add(enemy);
  }
  for (const enemy of touched) ctx.damage(enemy, stats.damage, 'marker');
}

function touching(ctx: SimContext, zone: Zone): Enemy[] {
  if (zone.shape.type !== 'band') return [];
  const { angle, length, width } = zone.shape;
  const end = { x: zone.x + Math.cos(angle) * length, y: zone.y + Math.sin(angle) * length };
  const middle = { x: (zone.x + end.x) / 2, y: (zone.y + end.y) / 2 };
  return ctx
    .near(middle.x, middle.y, (length + width) / 2)
    .filter(
      (enemy) => distance(enemy, closestOnSegment(enemy, zone, end)) <= width / 2 + enemy.radius,
    );
}

export const marker: WeaponDef = {
  id: 'marker',
  update(ctx, slot, stats) {
    if (slot.evolution === 'A') ink(ctx, slot, stats);
    if (slot.cooldown > 0) return;
    const targets = crowds(ctx, stats.range);
    if (targets.length === 0) return;
    slot.cooldown = stats.interval;
    stripes(ctx, stats, targets);
  },
  updateZone(ctx, zone) {
    if (zone.kind !== 'stripe' || zone.timer > 0) return;
    zone.timer = zone.memory.tick;
    for (const enemy of touching(ctx, zone)) {
      enemy.marked = Math.max(enemy.marked, zone.memory.mark);
      ctx.damage(enemy, zone.damage, 'marker');
    }
  },
};
