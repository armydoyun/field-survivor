/** 감싸기 판정: 고리 안에 몸 전체가 든 보스(펴기 · 종이 걸림)와 웅덩이(닦기). */
import { WRAP } from '../../data/bosses.ts';
import { damageEnemy } from '../damage.ts';
import { enemyDef } from '../enemies/index.ts';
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
    way.interrupt?.(enemy);
    const { x, y, radius, angle } = enemy;
    record(state, way.id, enemy, { x, y, radius, angle }, hold);
  }
}

/** 고리 안의 웅덩이를 지우고, 하나마다 쏟아진 잉크가 다친다. 제한 시간은 없다. */
function wipePuddles(state: GameState, loop: readonly Point[]): void {
  const boss = state.enemies.find((enemy) => enemy.type === 'spill' && enemy.hp > 0);
  if (!boss) return;
  const caught = state.hazards.filter(
    ({ attack, shape, x, y }) =>
      attack === 'puddle' &&
      shape.type === 'circle' &&
      containsCircle({ x, y }, shape.radius, loop),
  );
  if (caught.length === 0) return;
  state.hazards = state.hazards.filter((hazard) => !caught.includes(hazard));
  for (const { x, y, shape } of caught) {
    const radius = shape.type === 'circle' ? shape.radius : 0;
    record(state, 'wipe', boss, { x, y, radius, angle: 0 }, 0);
    damageEnemy(state, boss, boss.maxHp * WRAP.wipe.bossHp, 'loop');
  }
}

/** 올가미의 피해를 준 뒤에 부른다. 감싼 그 고리에는 '더 받는 피해'가 붙지 않는다. */
export function wrapLoop(state: GameState, loop: readonly Point[]): void {
  holdBosses(state, loop);
  wipePuddles(state, loop);
}
