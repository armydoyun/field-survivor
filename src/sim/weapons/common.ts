/** 여러 무기가 함께 쓰는 것. */
import { BLAST_TIME } from '../../data/weapon-rules.ts';
import { closestOnSegment, distance } from '../geometry.ts';
import type { Enemy, Point, SimContext, WeaponId, Zone } from '../types.ts';

/** 0, 1, -1, 2, -2 … 순서로 벌어지는 자리 */
export function fan(order: number): number {
  return order % 2 === 0 ? -order / 2 : (order + 1) / 2;
}

/** 가까운 적 candidates마리를 둘레(crowd)에 많이 모인 순서로 */
export function crowds(ctx: SimContext, range: number, candidates: number, crowd: number): Enemy[] {
  const { player } = ctx.state;
  return ctx
    .nearest(player.x, player.y, range, candidates)
    .map((enemy) => ({ enemy, size: ctx.near(enemy.x, enemy.y, crowd).length }))
    .sort((a, b) => b.size - a.size)
    .map((item) => item.enemy);
}

/** 띠 모양의 범위에 몸이 닿은 적 */
export function onBand(ctx: SimContext, zone: Zone): Enemy[] {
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

/** 발사체 · 띠처럼 부채꼴이 아닌 발동. 소리와 연출이 읽는다. */
export function emitFire(
  ctx: SimContext,
  weapon: WeaponId,
  at: Point,
  angle: number,
  radius = 0,
): void {
  ctx.emit({ type: 'fire', weapon, x: at.x, y: at.y, angle, radius, arc: 0 });
}

/** 원 안의 적을 한꺼번에 때린다. except는 방금 직접 맞힌 적 */
export function blast(
  ctx: SimContext,
  weapon: WeaponId,
  at: Point,
  radius: number,
  damage: number,
  except?: number,
): void {
  const { x, y } = at;
  for (const enemy of ctx.near(x, y, radius)) {
    if (enemy.id !== except) ctx.damage(enemy, damage, weapon);
  }
  ctx.addZone({
    weapon,
    kind: 'blast',
    x,
    y,
    shape: { type: 'circle', radius },
    damage: 0,
    life: BLAST_TIME,
  });
  emitFire(ctx, weapon, at, 0, radius);
}

/** 무거운 적은 끌려오지 않는다. */
export function drawTo(enemy: Enemy, to: Point, step: number): void {
  if (enemy.heavy) return;
  const gap = Math.hypot(to.x - enemy.x, to.y - enemy.y);
  if (gap === 0) return;
  const ratio = Math.min(1, step / gap);
  enemy.x += (to.x - enemy.x) * ratio;
  enemy.y += (to.y - enemy.y) * ratio;
}
