/** 올가미 피해의 크기와, 고리 안의 적에게 그 피해를 주는 것. */
import { LOOP } from '../../data/rules.ts';
import { tierRules } from '../../data/tiers.ts';
import { damageEnemy } from '../damage.ts';
import { enemyDef } from '../enemies/index.ts';
import { isEntering } from '../entrance.ts';
import { touchesPolygon } from '../geometry.ts';
import { hpScale } from '../scaling.ts';
import type { DamageSource, GameState, Point } from '../types.ts';

function baseDamage(state: GameState): number {
  const base = LOOP.damage + LOOP.damagePerLevel * state.player.level;
  return base * (1 + state.mods.loopDamage);
}

/** 일반 적과 정예가 받는 피해. 적 체력과 같은 배율(시간 · 덧칠)로 커져 끝까지 한 번에 지운다. */
export function loopDamage(state: GameState): number {
  return baseDamage(state) * hpScale(state.time) * (1 + tierRules(state.config.tier).enemyHp);
}

/** 보스의 체력에는 시간 배율이 없으므로 올가미도 배율 없이 들어간다. */
export function loopBossDamage(state: GameState): number {
  return baseDamage(state) * LOOP.bossRate;
}

/** 몸이 고리에 닿은 적(닫는 순간에는 선을 탄 적도)은 모두 다친다(looped가 대신하는 적은 빼고). rate는 덧그린 고리의 피해 비율 */
export function eraseEnemies(
  state: GameState,
  loop: readonly Point[],
  rate = 1,
  source: DamageSource = 'loop',
  drawn: readonly Point[] = loop,
): { hits: number; kills: number } {
  const [normal, boss] = [loopDamage(state) * rate, loopBossDamage(state) * rate];
  let hits = 0;
  let kills = 0;
  let stuck = 0;
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || isEntering(enemy)) continue;
    const def = enemyDef(enemy.type);
    const clung = source === 'loop' && def.clings?.(enemy);
    if (!clung && !touchesPolygon(enemy, enemy.radius, loop)) continue;
    if (def.looped?.(state, enemy, drawn)) continue;
    const amount = enemy.rank === 'boss' ? boss : normal;
    damageEnemy(state, enemy, amount * (enemy.marked > 0 ? LOOP.markedRate : 1), source);
    hits += 1;
    if (enemy.hp > 0) continue;
    kills += 1;
    if ((enemy.memory.taped ?? 0) > state.time) stuck += 1;
  }
  // '올가미 한 번'이므로 덧그린 고리는 세지 않는다.
  if (source === 'loop') state.stats.stuckBest = Math.max(state.stats.stuckBest, stuck);
  return { hits, kills };
}
