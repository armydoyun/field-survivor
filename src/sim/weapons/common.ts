/** 여러 무기가 함께 쓰는 것. */
import { BLAST_TIME } from '../../data/weapon-rules.ts';
import type { Enemy, Point, SimContext, WeaponId } from '../types.ts';

/** 0, 1, -1, 2, -2 … 순서로 벌어지는 자리 */
export function fan(order: number): number {
  return order % 2 === 0 ? -order / 2 : (order + 1) / 2;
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
