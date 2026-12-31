/** 얼룩: 느리고 단단하다. */
import type { EnemyDef } from '../types.ts';
import { advance, angleTo } from './steer.ts';

/** 밀리지 않는 것은 data의 heavy가 정한다. */
export const smudge: EnemyDef = {
  id: 'smudge',
  update(ctx, enemy) {
    advance(enemy, angleTo(enemy, ctx.state.player), enemy.speed);
  },
};
