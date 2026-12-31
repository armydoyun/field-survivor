/** 스테이플러: 연발로 쏘고 멈칫하게 한다. */
import { STAPLER } from '../../data/weapon-rules.ts';
import { TICK } from '../../data/rules.ts';
import type { Enemy, SimContext, WeaponDef, WeaponSlot, WeaponStats } from '../types.ts';
import { drawTo, emitFire } from './common.ts';

/** 가장 가까운 적 쪽의 각도. 사거리 안에 아무도 없으면 null */
function aim(ctx: SimContext, range: number): number | null {
  const { player } = ctx.state;
  const [enemy] = ctx.nearest(player.x, player.y, range, 1);
  return enemy ? Math.atan2(enemy.y - player.y, enemy.x - player.x) : null;
}

/** 가장 가까운 적에게 한 발. 총구를 좌우로 번갈아 옮긴다. 연발 중에 다 쓰러졌으면 쏘던 쪽으로 */
function staple(ctx: SimContext, slot: WeaponSlot, stats: Readonly<WeaponStats>): void {
  const { player } = ctx.state;
  slot.memory.angle = aim(ctx, stats.range) ?? slot.memory.angle;
  const { angle } = slot.memory;
  const side = slot.memory.left % 2 === 0 ? STAPLER.offset : -STAPLER.offset;
  const shot = ctx.shoot({
    weapon: 'stapler',
    x: player.x - Math.sin(angle) * side,
    y: player.y + Math.cos(angle) * side,
    radius: stats.radius,
    damage: stats.damage,
    life: stats.range / stats.speed,
    stun: stats.stun,
    angle,
    speed: stats.speed,
  });
  shot.memory.pull = stats.pull;
  emitFire(ctx, 'stapler', player, angle);
}

/** 제본기: 맞은 적 둘레의 무리를 한데 모으고 함께 멈칫시킨다. */
function bind(ctx: SimContext, center: Enemy, radius: number, stun: number): void {
  for (const other of ctx.near(center.x, center.y, radius)) {
    if (other === center || other.rank === 'boss') continue;
    const gap = Math.hypot(other.x - center.x, other.y - center.y);
    drawTo(other, center, gap * STAPLER.bindRate);
    other.stun = Math.max(other.stun, stun);
  }
}

export const stapler: WeaponDef = {
  id: 'stapler',
  update(ctx, slot, stats) {
    const { memory } = slot;
    // 겨눌 적이 생길 때까지 연발을 시작하지 않는다.
    const facing = slot.cooldown <= 0 ? aim(ctx, stats.range) : null;
    if (facing !== null) {
      memory.angle = facing;
      slot.cooldown = stats.interval;
      memory.left = stats.burst;
    }
    memory.gap = Math.max(0, (memory.gap ?? 0) - TICK);
    if (!(memory.left > 0) || memory.gap > 0) return;
    staple(ctx, slot, stats);
    memory.left -= 1;
    // 주기가 아주 짧으면 그 안에 다 쏠 수 있게 간격도 줄인다.
    memory.gap = Math.min(STAPLER.gap, stats.interval / stats.burst);
  },
  onHit(ctx, shot, enemy) {
    if (shot.memory.pull > 0) bind(ctx, enemy, shot.memory.pull, shot.stun);
  },
};
