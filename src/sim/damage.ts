/** 적에게 피해를 준다: 체력 · 통계 · 멈칫 · 밀어내기. */
import { WRAP } from '../data/bosses.ts';
import { CROWD } from '../data/rules.ts';
import { enemyDef } from './enemies/index.ts';
import { isEntering } from './entrance.ts';
import { distance } from './geometry.ts';
import type { DamageSource, Enemy, GameState, HitOptions } from './types.ts';
import { isHeld } from './wrap-state.ts';

/** 정해진 거리를 밀어내는 처음 속도. 속도는 CROWD.pushDecay로 줄어든다. */
export function pushAway(enemy: Enemy, from: { x: number; y: number }, reach: number): void {
  const gap = distance(enemy, from) || 1;
  const speed = reach * CROWD.pushDecay;
  enemy.push = { x: ((enemy.x - from.x) / gap) * speed, y: ((enemy.y - from.y) / gap) * speed };
}

/** 감싸기에 걸려 멈춘 보스는 더 아프다. */
function heldRate(enemy: Enemy): number {
  if (!isHeld(enemy)) return 1;
  const way = enemyDef(enemy.type).wrap;
  return way ? WRAP[way.id].damageRate : 1;
}

export function damageEnemy(
  state: GameState,
  enemy: Enemy,
  base: number,
  source: DamageSource,
  options: HitOptions = {},
): void {
  if (enemy.hp <= 0 || isEntering(enemy)) return;
  const amount = base * heldRate(enemy);
  // 남은 체력보다 큰 피해는 통계에 넣지 않는다. 무기끼리 비교할 때 과장되기 때문이다.
  const dealt = Math.min(amount, enemy.hp);
  state.stats.damage[source] = (state.stats.damage[source] ?? 0) + dealt;
  enemy.hp -= amount;
  if (enemy.hp <= 0) enemy.killer = source;
  // 보스는 멈칫하지 않는다. 연사 무기로 묶어 둘 수 있으면 패턴이 사라진다.
  if (options.stun && enemy.rank !== 'boss') enemy.stun = Math.max(enemy.stun, options.stun);
  if (options.push && !enemy.heavy) pushAway(enemy, options.from ?? state.player, options.push);
  state.events.push({ type: 'hit', target: enemy.id, source, x: enemy.x, y: enemy.y, amount });
}
