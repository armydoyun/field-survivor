/** 올가미 피해의 크기와, 고리 안의 적에게 그 피해를 주는 것. */
import { LOOP } from '../../data/rules.ts';
import { damageEnemy } from '../damage.ts';
import { touchesPolygon } from '../geometry.ts';
import { hpScale } from '../scaling.ts';
import type { GameState, Point } from '../types.ts';

function baseDamage(state: GameState): number {
  const base = LOOP.damage + LOOP.damagePerLevel * state.player.level;
  return base * (1 + state.mods.loopDamage);
}

/** 일반 적과 정예가 받는 피해. 적 체력과 같은 시간 배율로 커져 끝까지 한 번에 지운다. */
export function loopDamage(state: GameState): number {
  return baseDamage(state) * hpScale(state.time);
}

/** 보스의 체력에는 시간 배율이 없으므로 올가미도 배율 없이 들어간다. */
export function loopBossDamage(state: GameState): number {
  return baseDamage(state) * LOOP.bossRate;
}

/** 몸이 고리에 닿은 적은 모두 다친다. */
export function eraseEnemies(
  state: GameState,
  loop: readonly Point[],
): { hits: number; kills: number } {
  const [normal, boss] = [loopDamage(state), loopBossDamage(state)];
  let hits = 0;
  let kills = 0;
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || !touchesPolygon(enemy, enemy.radius, loop)) continue;
    const amount = enemy.rank === 'boss' ? boss : normal;
    damageEnemy(state, enemy, amount * (enemy.marked > 0 ? LOOP.markedRate : 1), 'loop');
    hits += 1;
    if (enemy.hp <= 0) kills += 1;
  }
  return { hits, kills };
}
