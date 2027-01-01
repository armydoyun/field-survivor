/** 적의 위험의 틱과 플레이어 피격 · 패배. */
import { PLAYER, TICK } from '../../data/rules.ts';
import { enemyDef } from '../enemies/index.ts';
import { announceHazard } from '../entities.ts';
import { isEntering } from '../entrance.ts';
import { closestOnSegment, distance, touchesFan } from '../geometry.ts';
import { isHushed } from '../habits/librarian.ts';
import type { FoeId, GameState, Hazard, Player } from '../types.ts';
import { isHeld } from '../wrap-state.ts';

/** foe는 때린 것. 몸이 아프지 않은 적(쉼표)은 때리지 않은 것이다. */
function hurt(state: GameState, amount: number, foe: FoeId): void {
  const { player } = state;
  if (amount <= 0) return;
  if (player.invulnerable > 0 || player.hp <= 0) return;
  player.hp = Math.max(0, player.hp - amount);
  player.invulnerable = PLAYER.invulnerable;
  state.stats.unhurt = 0;
  state.events.push({ type: 'hurt', amount, foe });
}

function reaches(hazard: Hazard, player: Player): boolean {
  const { shape } = hazard;
  if (shape.type === 'circle') return distance(hazard, player) <= shape.radius + player.radius;
  if (shape.type === 'fan') return touchesFan(player, player.radius, hazard, shape);
  const end = {
    x: hazard.x + Math.cos(shape.angle) * shape.length,
    y: hazard.y + Math.sin(shape.angle) * shape.length,
  };
  const gap = distance(player, closestOnSegment(player, hazard, end));
  return gap <= shape.width / 2 + player.radius;
}

function updateHazard(state: GameState, hazard: Hazard): void {
  hazard.px = hazard.x;
  hazard.py = hazard.y;
  if (hazard.warn > 0) {
    hazard.warn = Math.max(0, hazard.warn - TICK);
    if (hazard.warn === 0) announceHazard(state, hazard, 'act');
    return;
  }
  hazard.x += hazard.vx * TICK;
  hazard.y += hazard.vy * TICK;
  hazard.life -= TICK;
  if (hazard.life <= 0 || !reaches(hazard, state.player)) return;
  hurt(state, hazard.damage, hazard.owner);
  if (hazard.isBullet) hazard.life = 0;
}

/** 적 탄 · 범위 · 접촉에 맞는다. 체력이 0이 되면 이 틱에서 판이 끝난다. */
export function updateHazards(state: GameState): void {
  const { player } = state;
  state.stats.unhurt += TICK;
  for (const hazard of state.hazards) updateHazard(state, hazard);
  state.hazards = state.hazards.filter((hazard) => hazard.life > 0);
  for (const enemy of state.enemies) {
    // 감싸기에 걸린 보스와 아직 그려지는 보스는 몸으로도 때리지 않는다.
    if (enemy.hp <= 0 || isHeld(enemy) || isEntering(enemy)) continue;
    if (isHushed(enemy, state.time)) continue;
    const bumped = distance(enemy, player) <= enemy.radius + player.radius;
    if (bumped || enemyDef(enemy.type).touches?.(state, enemy)) {
      hurt(state, enemy.damage, enemy.type);
    }
  }
  if (player.hp > 0) return;
  state.status = 'dead';
  state.events.push({ type: 'end', result: 'dead' });
}
