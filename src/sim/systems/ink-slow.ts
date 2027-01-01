/** 풀: 내 선에 닿아 있는 적은 느리게 걷는다(보스 제외). */
import { LOOP } from '../../data/rules.ts';
import type { Enemy, Point, SimContext } from '../types.ts';

/** 지금 선에 몸이 닿은 적. 풀이 없거나 선이 없으면 비어 있다. */
export function inked(ctx: SimContext): ReadonlySet<Enemy> {
  const touched = new Set<Enemy>();
  const { trail, mods } = ctx.state;
  if (mods.inkSlow === 0 || trail.length === 0) return touched;
  for (const { x, y } of trail.points) {
    for (const enemy of ctx.near(x, y, LOOP.inkReach)) {
      if (enemy.rank !== 'boss') touched.add(enemy);
    }
  }
  return touched;
}

/** from에서 지금 자리까지 스스로 간 거리를 줄인다. rate는 음수(풀은 mods.inkSlow) */
export function holdBack(enemy: Enemy, from: Point, rate: number): void {
  const keep = 1 + rate;
  enemy.x = from.x + (enemy.x - from.x) * keep;
  enemy.y = from.y + (enemy.y - from.y) * keep;
}
