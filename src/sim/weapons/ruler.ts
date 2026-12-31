/** 자: 부채꼴로 휘두른다. */
import { angleBetween } from '../geometry.ts';
import type { SimContext, WeaponDef, WeaponStats } from '../types.ts';

const HALF_TURN_DEGREES = 180;

/** 몸의 폭만큼은 부채꼴 밖이어도 맞는다. */
function swing(ctx: SimContext, stats: Readonly<WeaponStats>, angle: number): void {
  const { player } = ctx.state;
  const arc = (stats.arc * Math.PI) / HALF_TURN_DEGREES;
  for (const enemy of ctx.near(player.x, player.y, stats.radius)) {
    const gap = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    const toward = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    const slack = gap > enemy.radius ? Math.asin(enemy.radius / gap) : Math.PI;
    if (angleBetween(angle, toward) > arc / 2 + slack) continue;
    ctx.damage(enemy, stats.damage, 'ruler', { push: stats.push, from: player });
  }
  const { x, y } = player;
  ctx.emit({ type: 'fire', weapon: 'ruler', x, y, angle, radius: stats.radius, arc });
}

/** 이동 방향(멈춰 있으면 마지막 방향)으로 휘두른다. 여러 번이면 한 바퀴를 고르게 나눈다. */
export const ruler: WeaponDef = {
  id: 'ruler',
  update(ctx, slot, stats) {
    if (slot.cooldown > 0) return;
    slot.cooldown = stats.interval;
    const { facing } = ctx.state.player;
    const forward = Math.atan2(facing.y, facing.x);
    for (let index = 0; index < stats.count; index += 1) {
      swing(ctx, stats, forward + (index * Math.PI * 2) / stats.count);
    }
  },
};
