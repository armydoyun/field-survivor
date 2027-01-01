/** 정예 하나를 내보낸다. */
import { ELITE, enemyData } from '../../data/enemies.ts';
import type { EnemyId } from '../../data/schema.ts';
import { distance } from '../geometry.ts';
import type { Enemy, SimContext } from '../types.ts';
import { edgePoint, isFull, spawnGroup } from './spawn.ts';

function promote(enemy: Enemy): void {
  enemy.rank = 'elite';
  enemy.hp *= ELITE.hp;
  enemy.maxHp = enemy.hp;
  enemy.radius *= ELITE.size;
  enemy.xp *= ELITE.xp;
}

/** 동시에 있을 수 있는 수를 채웠으면 새로 부르지 않고 가장 먼 것이 정예가 된다. */
export function spawnElite(ctx: SimContext, id: EnemyId): void {
  const { state } = ctx;
  const at = edgePoint(ctx, 0);
  if (!isFull(state, id)) {
    promote(spawnGroup(state, id, at, enemyData(id).group ?? 1)[0]);
    return;
  }
  const plain = state.enemies.filter(({ type, rank }) => type === id && rank === 'normal');
  const gap = (enemy: Enemy) => distance(enemy, state.player);
  const [farthest] = plain.sort((a, b) => gap(b) - gap(a));
  if (farthest) promote(farthest);
}
