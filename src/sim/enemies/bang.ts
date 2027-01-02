/** 느낌표: 천천히 걸어온다. 올가미로는 지워지지 않고, 몸 가운데를 감싸면 불이 붙어 터진다. */
import { BANG, enemyData } from '../../data/enemies.ts';
import { addHazard } from '../entities.ts';
import { isInside } from '../geometry.ts';
import type { EnemyDef, GameState, Hazard } from '../types.ts';
import { advance, angleTo } from './steer.ts';

/** 불붙은 느낌표의 터질 자리. memory.fuse는 그 Hazard의 id다. */
function fuseOf(state: GameState, fuse: number | undefined): Hazard | undefined {
  return fuse === undefined ? undefined : state.hazards.find((hazard) => hazard.id === fuse);
}

export const bang: EnemyDef = {
  id: 'bang',
  update({ state }, enemy) {
    if (enemy.memory.fuse === undefined) {
      advance(enemy, angleTo(enemy, state.player), enemy.speed);
    }
  },
  /** 스친 것은 괜찮다. 덧그린 고리도 불을 붙인다. */
  looped(state, enemy, drawn) {
    if (enemy.memory.fuse !== undefined || !isInside(enemy, drawn)) return true;
    const hazard = addHazard(state, {
      owner: 'bang',
      x: enemy.x,
      y: enemy.y,
      shape: { type: 'circle', radius: BANG.radius },
      damage: (BANG.damage * enemy.damage) / enemyData('bang').damage,
      warn: BANG.fuse,
      life: BANG.burst,
      attack: 'burst',
    });
    enemy.memory.fuse = hazard.id;
    return true;
  },
  /** 예고가 끝나면 몸은 사라진다. 지운 것이 아니라 처치 수도 경험치도 없다. */
  linger({ state }, enemy) {
    if (enemy.memory.fuse === undefined) return;
    const hazard = fuseOf(state, enemy.memory.fuse);
    if (hazard && hazard.warn > 0) {
      // 밀리거나 끌려가면 터질 자리도 따라간다.
      hazard.x = enemy.x;
      hazard.y = enemy.y;
      return;
    }
    enemy.hp = 0;
    state.enemies = state.enemies.filter((other) => other !== enemy);
  },
  /** 터지기 전에 지웠으면 터지지 않는다. */
  onDeath({ state }, enemy) {
    const hazard = fuseOf(state, enemy.memory.fuse);
    if (hazard && hazard.warn > 0) state.hazards = state.hazards.filter((item) => item !== hazard);
  },
};
