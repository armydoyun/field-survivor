import { PENCIL } from '../../data/weapons.ts';
import type { WeaponDef } from '../types.ts';

/** 0, 1, -1, 2, -2 … 순서로 벌어지는 자리 */
function fan(order: number): number {
  return order % 2 === 0 ? -order / 2 : (order + 1) / 2;
}

/** 여러 발이면 가까운 적부터 한 발씩 나눠 쏜다. 적이 모자라면 같은 적에게 조금 벌려 쏜다. */
export const pencil: WeaponDef = {
  id: 'pencil',
  update(ctx, slot, stats) {
    if (slot.cooldown > 0) return;
    const { player } = ctx.state;
    const targets = ctx.nearest(player.x, player.y, stats.range, stats.count);
    if (targets.length === 0) return;
    slot.cooldown = stats.interval;
    for (let index = 0; index < stats.count; index += 1) {
      const target = targets[index % targets.length];
      const aim = Math.atan2(target.y - player.y, target.x - player.x);
      const angle = aim + fan(Math.floor(index / targets.length)) * PENCIL.spread;
      ctx.shoot({
        weapon: 'pencil',
        x: player.x,
        y: player.y,
        radius: stats.radius,
        damage: stats.damage,
        life: stats.range / stats.speed,
        pierce: stats.pierce,
        angle,
        speed: stats.speed,
      });
      ctx.emit({
        type: 'fire',
        weapon: 'pencil',
        x: player.x,
        y: player.y,
        angle,
        radius: 0,
        arc: 0,
      });
    }
  },
};
