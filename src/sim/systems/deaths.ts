/** 죽은 적 정리: 처치 · 떨어뜨리기 · 보스 골드 · 승리. */
import { bossData } from '../../data/bosses.ts';
import { PROOF } from '../../data/habits.ts';
import { ELITE_ITEM_CHANCE } from '../../data/items.ts';
import { LOOP, PICKUP } from '../../data/rules.ts';
import { stageData } from '../../data/stages/index.ts';
import { recordBossSpot } from '../doodle.ts';
import { addPickup } from '../drops.ts';
import { enemyDef } from '../enemies/index.ts';
import { isChecked } from '../habits/proofreader.ts';
import type { BossId, Enemy, GameState, SimContext } from '../types.ts';
import { dropItem } from './items.ts';

/** 골드를 적고 그 보스의 탄과 범위를 치운다. 이 지면의 마지막 보스면 이긴다. */
function fellBoss(state: GameState, id: BossId): void {
  state.stats.bosses.push(id);
  state.stats.bonusGold += bossData(id).gold;
  state.hazards = state.hazards.filter((hazard) => hazard.owner !== id);
  state.events.push({ type: 'boss', boss: id, phase: 'down' });
  // 같은 틱에 죽었으면 진 것이다.
  if (stageData(state.config.stage).finalBoss !== id || state.status !== 'running') return;
  state.status = 'won';
  state.events.push({ type: 'end', result: 'won' });
}

function bury(ctx: SimContext, enemy: Enemy, dead: readonly Enemy[]): void {
  const { state } = ctx;
  const def = enemyDef(enemy.type);
  state.stats.kills += 1;
  if (enemy.killer === 'eraser') state.stats.rubbed += 1;
  ctx.emit({
    type: 'kill',
    target: enemy.id,
    source: enemy.killer ?? 'loop',
    enemy: enemy.type,
    rank: enemy.rank,
    x: enemy.x,
    y: enemy.y,
    radius: enemy.radius,
    angle: enemy.angle,
  });
  if (enemy.xp > 0) {
    // 올가미로 지웠으면 더 많이, 주우러 갈 것 없이 이 틱에 바로 먹는다.
    const looped = enemy.killer === 'loop';
    // 형광펜의 '표시'와 교정자의 ✓가 함께 붙어도 한 번만 곱한다.
    const checked = looped && isChecked(enemy, state.time);
    const marked = looped && enemy.marked > 0 ? LOOP.markedXpRate : 1;
    const bonus = Math.max(marked, checked ? PROOF.xpRate : 1);
    if (checked) ctx.emit({ type: 'proof', x: enemy.x, y: enemy.y });
    const together = def.xpRate?.(enemy, dead) ?? 1;
    const value = enemy.xp * together * (looped ? LOOP.xpRate * bonus : 1);
    addPickup(state, 'xp', enemy.x, enemy.y, value).absorbed = looped;
  }
  if (enemy.rank === 'elite') {
    addPickup(state, 'chest', enemy.x, enemy.y, 0);
    // 상자와 겹치지 않게 옆에 둔다.
    if (ctx.random() < ELITE_ITEM_CHANCE) dropItem(state, enemy.x + PICKUP.itemBeside, enemy.y);
  }
  if (enemy.rank === 'boss') {
    recordBossSpot(state, enemy);
    fellBoss(state, enemy.type as BossId);
  }
  def.onDeath?.(ctx, enemy);
}

export function clearDead(ctx: SimContext): void {
  const dead = ctx.state.enemies.filter((enemy) => enemy.hp <= 0);
  if (dead.length === 0) return;
  ctx.state.enemies = ctx.state.enemies.filter((enemy) => enemy.hp > 0);
  for (const enemy of dead) bury(ctx, enemy, dead);
}
