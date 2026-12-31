/** 스테이플러: 연발로 쏘고 멈칫하게 한다. */
import { STAPLER } from '../../data/weapon-rules.ts';
import { TICK } from '../../data/rules.ts';
import type { Enemy, SimContext, WeaponDef, WeaponSlot, WeaponStats } from '../types.ts';
import { drawTo, emitFire } from './common.ts';

/** 이동 방향으로 한 발. 총구를 좌우로 번갈아 옮긴다. */
function staple(ctx: SimContext, slot: WeaponSlot, stats: Readonly<WeaponStats>): void {
  const { player } = ctx.state;
  const angle = Math.atan2(player.facing.y, player.facing.x);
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
    if (slot.cooldown <= 0) {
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
