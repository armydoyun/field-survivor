import { addPickup } from '../drops.ts';
import { enemyDef } from '../enemies/index.ts';
import type { Enemy, SimContext } from '../types.ts';

function bury(ctx: SimContext, enemy: Enemy): void {
  const { state } = ctx;
  state.stats.kills += 1;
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
  const drop = addPickup(state, 'xp', enemy.x, enemy.y, enemy.xp);
  // 올가미로 지웠으면 주우러 갈 것 없이 이 틱에 바로 먹는다.
  drop.absorbed = enemy.killer === 'loop';
  enemyDef(enemy.type).onDeath?.(ctx, enemy);
}

export function clearDead(ctx: SimContext): void {
  const dead = ctx.state.enemies.filter((enemy) => enemy.hp <= 0);
  if (dead.length === 0) return;
  ctx.state.enemies = ctx.state.enemies.filter((enemy) => enemy.hp > 0);
  for (const enemy of dead) bury(ctx, enemy);
}
