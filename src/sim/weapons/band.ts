/** 고무줄: 튕기는 발사체. */
import { BAND } from '../../data/weapon-rules.ts';
import type { Enemy, Shot, SimContext, WeaponDef } from '../types.ts';
import { emitFire, fan } from './common.ts';

function aim(from: { x: number; y: number }, to: Enemy): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** 뭉치: 튕기는 순간 하나가 더 갈라져 다른 적에게 간다. */
function fork(ctx: SimContext, shot: Shot, target: Enemy): void {
  shot.memory.split -= 1;
  const child = ctx.shoot({
    weapon: 'band',
    x: shot.x,
    y: shot.y,
    radius: shot.radius,
    damage: shot.damage,
    life: BAND.life,
    bounce: shot.bounce,
    push: shot.push,
    angle: aim(shot, target) + BAND.spread,
    speed: Math.hypot(shot.vx, shot.vy),
  });
  child.hitIds.push(...shot.hitIds);
  child.memory.split = shot.memory.split;
}

export const band: WeaponDef = {
  id: 'band',
  update(ctx, slot, stats) {
    if (slot.cooldown > 0) return;
    const { player } = ctx.state;
    const targets = ctx.nearest(player.x, player.y, stats.range, stats.count);
    if (targets.length === 0) return;
    slot.cooldown = stats.interval;
    for (let index = 0; index < stats.count; index += 1) {
      const spread = fan(Math.floor(index / targets.length)) * BAND.spread;
      const angle = aim(player, targets[index % targets.length]) + spread;
      const shot = ctx.shoot({
        weapon: 'band',
        x: player.x,
        y: player.y,
        radius: stats.radius,
        damage: stats.damage,
        life: BAND.life,
        bounce: stats.bounce,
        pierce: stats.pierce,
        push: stats.push,
        angle,
        speed: stats.speed,
      });
      shot.memory.split = stats.split;
      emitFire(ctx, 'band', player, angle);
    }
  },
  /** 아직 맞히지 않은 가까운 적 쪽으로 꺾는다. */
  onHit(ctx, shot) {
    if (shot.bounce <= 0) return;
    const [first, second] = ctx
      .nearest(shot.x, shot.y, BAND.reach, Infinity)
      .filter((enemy) => !shot.hitIds.includes(enemy.id));
    if (!first) return;
    shot.bounce -= 1;
    const speed = Math.hypot(shot.vx, shot.vy);
    const angle = aim(shot, first);
    shot.vx = Math.cos(angle) * speed;
    shot.vy = Math.sin(angle) * speed;
    shot.life = BAND.life;
    if (shot.memory.split > 0) fork(ctx, shot, second ?? first);
  },
};
