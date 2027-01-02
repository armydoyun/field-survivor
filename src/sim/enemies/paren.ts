/** 괄호: 괄호에 싸인 채 천천히 걸어온다. 첫 올가미는 괄호만 벗긴다. */
import type { EnemyDef } from '../types.ts';
import { advance, angleTo } from './steer.ts';

/** memory.bare가 1이면 벗겨졌다. 무기 · 물감 · 아이템의 피해는 괄호와 상관없다. */
export const paren: EnemyDef = {
  id: 'paren',
  update({ state }, enemy) {
    advance(enemy, angleTo(enemy, state.player), enemy.speed);
  },
  looped(state, enemy) {
    if (enemy.memory.bare) return false;
    enemy.memory.bare = 1;
    const { x, y, radius } = enemy;
    state.events.push({ type: 'strip', x, y, radius });
    return true;
  },
};
