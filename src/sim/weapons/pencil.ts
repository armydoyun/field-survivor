/** 연필: 가까운 적에게 심을 쏜다. */
import { PENCIL } from '../../data/weapon-rules.ts';
import type { WeaponDef } from '../types.ts';
import { emitFire, fan } from './common.ts';

/**
 * 여러 발이면 가까운 적부터 한 발씩 나눠 쏜다. 적이 모자라면 같은 적에게 조금 벌려 쏜다.
 * 색연필(B)은 가장 가까운 적 쪽으로 갈래를 펼친다.
 */
export const pencil: WeaponDef = {
  id: 'pencil',
  update(ctx, slot, stats) {
    if (slot.cooldown > 0) return;
    const { player } = ctx.state;
    const spreads = slot.evolution === 'B';
    const targets = ctx.nearest(player.x, player.y, stats.range, spreads ? 1 : stats.count);
    if (targets.length === 0) return;
    slot.cooldown = stats.interval;
    const width = spreads ? PENCIL.fanSpread : PENCIL.spread;
    for (let index = 0; index < stats.count; index += 1) {
      const target = targets[index % targets.length];
      const aim = Math.atan2(target.y - player.y, target.x - player.x);
      const angle = aim + fan(Math.floor(index / targets.length)) * width;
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
      emitFire(ctx, 'pencil', player, angle);
    }
  },
};
