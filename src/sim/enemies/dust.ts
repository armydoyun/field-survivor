/** 먼지: 곧장 걸어온다. */
import type { EnemyDef } from '../types.ts';
import { advance, angleTo } from './steer.ts';

export const dust: EnemyDef = {
  id: 'dust',
  update(ctx, enemy) {
    advance(enemy, angleTo(enemy, ctx.state.player), enemy.speed);
  },
};
