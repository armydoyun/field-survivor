/** 책벌레: 좌우로 흔들리며 다가온다. */
import { BUG } from '../../data/enemies.ts';
import type { EnemyDef } from '../types.ts';
import { advance, angleTo } from './steer.ts';

export const bug: EnemyDef = {
  id: 'bug',
  update(ctx, enemy) {
    // id로 박자를 어긋나게 해 떼가 한 몸처럼 움직이지 않게 한다.
    const sway = Math.sin(enemy.age * BUG.frequency + enemy.id) * BUG.sway;
    advance(enemy, angleTo(enemy, ctx.state.player) + sway, enemy.speed);
  },
};
