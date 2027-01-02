/** 잉크 튐(올가미의 완성): 올가미가 지운 자리에서 얼룩이 튀어 옆의 적을 해친다. */
import { LOOP_FORMS } from '../../data/lasso.ts';
import { damageEnemy } from '../damage.ts';
import { isEntering } from '../entrance.ts';
import { distance } from '../geometry.ts';
import { splashDamage } from '../loop-stats.ts';
import type { GameState } from '../types.ts';

/**
 * 방금 닫은 올가미가 지운 적(죽음 정리 전)마다 한 번 튄다. 튄 것으로 지운 적은 올가미 처치가 아니라
 * 다시 튀지 않는다. 보스에게는 닿지 않는다.
 */
export function splashInk(state: GameState): void {
  if (state.lasso.form !== 'splash') return;
  const spots = state.enemies
    .filter((enemy) => enemy.hp <= 0 && enemy.killer === 'loop')
    .map(({ x, y }) => ({ x, y }));
  if (spots.length === 0) return;
  const amount = splashDamage(state);
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || enemy.rank === 'boss' || isEntering(enemy)) continue;
    const reach = LOOP_FORMS.splash.radius + enemy.radius;
    // 여러 얼룩이 닿아도 한 번만 다친다.
    if (spots.some((spot) => distance(spot, enemy) <= reach)) {
      damageEnemy(state, enemy, amount, 'splash');
    }
  }
  state.events.push({ type: 'splash', spots });
}
