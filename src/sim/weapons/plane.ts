/** 종이비행기: 적을 쫓아가 터진다. */
import { PLANE } from '../../data/weapon-rules.ts';
import { TICK } from '../../data/rules.ts';
import type { Enemy, Shot, SimContext, WeaponDef } from '../types.ts';
import { blast, emitFire, fan } from './common.ts';

/** 쫓던 적이 사라졌으면 가장 가까운 적으로 바꾼다. */
function quarry(ctx: SimContext, shot: Shot): Enemy | undefined {
  const current = ctx.state.enemies.find((enemy) => enemy.id === shot.memory.target);
  if (current && current.hp > 0) return current;
  const [next] = ctx.nearest(shot.x, shot.y, shot.memory.range, 1);
  if (next) shot.memory.target = next.id;
  return next;
}

export const plane: WeaponDef = {
  id: 'plane',
  update(ctx, slot, stats) {
    if (slot.cooldown > 0) return;
    const { player } = ctx.state;
    const targets = ctx.nearest(player.x, player.y, stats.range, stats.count);
    if (targets.length === 0) return;
    slot.cooldown = stats.interval;
    for (let index = 0; index < stats.count; index += 1) {
      const target = targets[index % targets.length];
      const toward = Math.atan2(target.y - player.y, target.x - player.x);
      const angle = toward + fan(index) * PLANE.spread;
      const shot = ctx.shoot({
        weapon: 'plane',
        x: player.x,
        y: player.y,
        radius: slot.evolution === 'B' ? PLANE.bomberRadius : PLANE.radius,
        damage: stats.damage,
        life: PLANE.life,
        angle,
        speed: stats.speed,
      });
      Object.assign(shot.memory, { target: target.id, blast: stats.radius, range: stats.range });
      emitFire(ctx, 'plane', player, angle);
    }
  },
  steer(ctx, shot) {
    const target = quarry(ctx, shot);
    if (!target) return;
    const speed = Math.hypot(shot.vx, shot.vy);
    const heading = Math.atan2(shot.vy, shot.vx);
    const goal = Math.atan2(target.y - shot.y, target.x - shot.x);
    const turn = Math.atan2(Math.sin(goal - heading), Math.cos(goal - heading));
    const limit = PLANE.turn * TICK;
    const angle = heading + Math.max(-limit, Math.min(limit, turn));
    shot.vx = Math.cos(angle) * speed;
    shot.vy = Math.sin(angle) * speed;
  },
  onHit(ctx, shot, enemy) {
    blast(ctx, 'plane', shot, shot.memory.blast, shot.damage, enemy.id);
  },
};
