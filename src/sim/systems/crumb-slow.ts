/** 지우개 가루: 그 위의 적은 느리게 걷는다(보스 제외). */
import type { Enemy, SimContext } from '../types.ts';

/** 지금 가루에 몸이 닿은 적 */
export function crumbed(ctx: SimContext): ReadonlySet<Enemy> {
  const touched = new Set<Enemy>();
  for (const zone of ctx.state.zones) {
    if (zone.kind !== 'crumbs' || zone.shape.type !== 'circle') continue;
    for (const enemy of ctx.near(zone.x, zone.y, zone.shape.radius)) {
      if (enemy.rank !== 'boss') touched.add(enemy);
    }
  }
  return touched;
}
