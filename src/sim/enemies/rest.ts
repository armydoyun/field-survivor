/** 쉼표: 아주 느리다. 둘레에 들어온 플레이어의 선을 끊는다. 몸은 아프지 않다. */
import { REST } from '../../data/enemies.ts';
import { cutTrail } from '../cut-trail.ts';
import { distance } from '../geometry.ts';
import type { EnemyDef } from '../types.ts';
import { advance, angleTo } from './steer.ts';

/** 정예도 끊는 반경은 같다. 커지면 감쌀 수 없다. 멈칫한 동안에는 끊지 않는다. */
export const rest: EnemyDef = {
  id: 'rest',
  update({ state }, enemy) {
    advance(enemy, angleTo(enemy, state.player), enemy.speed);
    if (distance(enemy, state.player) <= REST.quiet) cutTrail(state);
  },
};
