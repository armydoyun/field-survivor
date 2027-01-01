/** 화가 '덧칠': 닫은 고리 모양의 물감이 남아, 위에 있는 적을 해친다. */
import { PAINT } from '../../data/habits.ts';
import { TICK } from '../../data/rules.ts';
import { perimeter, resample, touchesPolygon } from '../geometry.ts';
import { loopBossDamage, loopDamage } from '../systems/loop-damage.ts';
import type { GameState, Point, SimContext } from '../types.ts';

export function paint(state: GameState, drawn: Point[]): void {
  const points = resample(drawn, perimeter(drawn) / PAINT.points);
  state.pools.push({ points, left: PAINT.hold });
  if (state.pools.length > PAINT.most) state.pools.shift();
}

/** 피해를 주는 틱. 판의 시계를 틱 수로 세어, 장이 겹쳐도 박자가 같다. */
function struck(time: number): boolean {
  return Math.round(time / TICK) % Math.round(PAINT.every / TICK) === 0;
}

/** 두 장이 겹친 자리에서도 한 번만 다친다. */
export function tickPools(ctx: SimContext): void {
  const { state } = ctx;
  if (state.pools.length === 0) return;
  for (const pool of state.pools) pool.left -= TICK;
  state.pools = state.pools.filter((pool) => pool.left > 0);
  if (!struck(state.time)) return;
  const normal = loopDamage(state) * PAINT.rate * PAINT.every;
  const boss = loopBossDamage(state) * PAINT.bossRate * PAINT.every;
  for (const enemy of state.enemies) {
    const painted = state.pools.some((pool) => touchesPolygon(enemy, enemy.radius, pool.points));
    if (painted) ctx.damage(enemy, enemy.rank === 'boss' ? boss : normal, 'paint');
  }
}
