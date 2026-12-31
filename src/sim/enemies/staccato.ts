/** 스타카토: 두 박을 서 있다가 한 박에 걸쳐 뛴다. 내릴 자리를 한 박 전에 정해 보여 준다. */
import { STACCATO } from '../../data/enemies.ts';
import { BEAT, TICK } from '../../data/rules.ts';
import { beatAt, beatStarts } from '../beat.ts';
import { distance } from '../geometry.ts';
import type { Enemy, EnemyDef, GameState } from '../types.ts';
import { advance, angleTo } from './steer.ts';

function aim(state: GameState, enemy: Enemy): void {
  enemy.angle = angleTo(enemy, state.player);
  enemy.landing = {
    x: enemy.x + Math.cos(enemy.angle) * STACCATO.leap,
    y: enemy.y + Math.sin(enemy.angle) * STACCATO.leap,
  };
  enemy.memory.leapBeat = beatAt(state.time) + 1;
}

/** 밀렸더라도 보여 준 자리에 박이 끝날 때 내린다. 늦었으면 닿는 데까지만 간다. */
function leap(state: GameState, enemy: Enemy): void {
  const { landing, memory } = enemy;
  if (!landing) return;
  const left = (memory.leapBeat + 1) * BEAT - state.time;
  const fastest = (STACCATO.leap / BEAT) * STACCATO.hurry;
  const gap = distance(enemy, landing);
  advance(enemy, angleTo(enemy, landing), Math.min(gap / Math.max(TICK, left), fastest));
}

export const staccato: EnemyDef = {
  id: 'staccato',
  update({ state }, enemy) {
    const now = beatAt(state.time);
    if (enemy.landing && now > enemy.memory.leapBeat) delete enemy.landing;
    if (enemy.landing) {
      if (now === enemy.memory.leapBeat) leap(state, enemy);
    } else if (beatStarts(state.time) && now % STACCATO.cycle === STACCATO.aimBeat) {
      aim(state, enemy);
    }
  },
  recalled(_state, enemy) {
    delete enemy.landing;
  },
};
