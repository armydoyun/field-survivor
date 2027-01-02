/** 감싸기 판정: 고리 안에 몸 전체가 든 보스와, 보스가 깔아 둔 것(닦기). 보스마다 다른 것은 그 보스 파일에 있다. */
import { WRAP } from '../../data/bosses.ts';
import { damageEnemy } from '../damage.ts';
import { enemyDef } from '../enemies/index.ts';
import { isEntering } from '../entrance.ts';
import { containsCircle } from '../geometry.ts';
import type { BossId, Enemy, GameState, Mark, Point, WrapId } from '../types.ts';

function record(state: GameState, id: WrapId, boss: Enemy, mark: Mark, held: number): void {
  state.stats.wraps[id] = (state.stats.wraps[id] ?? 0) + 1;
  state.events.push({
    type: 'wrap',
    wrap: id,
    boss: boss.type as BossId,
    target: boss.id,
    held,
    ...mark,
  });
}

/** 지금 열려 있는 보스를 멈추고 하던 공격을 끊는다. */
function holdBosses(state: GameState, loop: readonly Point[]): void {
  for (const enemy of state.enemies) {
    const { wrap } = enemy;
    if (enemy.hp <= 0 || !wrap?.open) continue;
    const way = enemyDef(enemy.type).wrap;
    if (!way || !containsCircle(enemy, enemy.radius, loop)) continue;
    const { hold } = WRAP[way.id];
    Object.assign(wrap, { open: false, cooldown: WRAP.cooldown, held: hold, heldTotal: hold });
    enemy.warning = null;
    way.interrupt?.(enemy, state);
    const { x, y, radius, angle } = enemy;
    record(state, way.id, enemy, { x, y, radius, angle }, hold);
  }
}

/** 보스가 깔아 둔 것을 지우고, 하나마다 그 보스가 다친다. 제한 시간은 없다. */
function wipeMarks(state: GameState, loop: readonly Point[]): void {
  for (const boss of state.enemies) {
    if (boss.hp <= 0 || !boss.wrap || isEntering(boss)) continue;
    for (const mark of enemyDef(boss.type).wipe?.(state, loop) ?? []) {
      record(state, 'wipe', boss, mark, 0);
      damageEnemy(state, boss, boss.maxHp * WRAP.wipe.bossHp, 'loop');
    }
  }
}

/** 올가미의 피해를 준 뒤에 부른다. 감싼 그 고리에는 '더 받는 피해'가 붙지 않는다. */
export function wrapLoop(state: GameState, loop: readonly Point[]): void {
  holdBosses(state, loop);
  wipeMarks(state, loop);
}
