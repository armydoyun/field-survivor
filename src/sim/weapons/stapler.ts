/** 스테이플러: 연발로 쏘고 멈칫하게 한다. */
import { STAPLER } from '../../data/weapon-rules.ts';
import { TICK } from '../../data/rules.ts';
import { startPull } from '../pull.ts';
import type { Enemy, Shot, SimContext, WeaponDef, WeaponSlot, WeaponStats } from '../types.ts';
import { emitFire } from './common.ts';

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
  Object.assign(shot.memory, { pull: stats.pull, burst: slot.memory.burst });
  emitFire(ctx, 'stapler', player, angle);
}

/** 이 연발에서 처음 맞은 것인가. 한 연발은 한 번만 묶는다. */
function firstOfBurst(ctx: SimContext, shot: Shot): boolean {
  const slot = ctx.state.weapons.find((item) => item.id === 'stapler');
  if (!slot || shot.memory.burst <= (slot.memory.bound ?? 0)) return false;
  slot.memory.bound = shot.memory.burst;
  return true;
}

/** 제본기: 맞은 적 둘레의 무리가 그쪽으로 미끄러져 모이고 함께 멈칫한다. */
function bind(ctx: SimContext, center: Enemy, radius: number, stun: number): void {
  for (const other of ctx.near(center.x, center.y, radius)) {
    if (other === center || other.rank === 'boss') continue;
    startPull(other, center, STAPLER.bindRate, STAPLER.bindTime, ctx.state.player);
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
      memory.burst = (memory.burst ?? 0) + 1;
    }
    memory.gap = Math.max(0, (memory.gap ?? 0) - TICK);
    if (!(memory.left > 0) || memory.gap > 0) return;
    staple(ctx, slot, stats);
    memory.left -= 1;
    // 주기가 아주 짧으면 그 안에 다 쏠 수 있게 간격도 줄인다.
    memory.gap = Math.min(STAPLER.gap, stats.interval / stats.burst);
  },
  onHit(ctx, shot, enemy) {
    if (shot.memory.pull > 0 && firstOfBurst(ctx, shot)) {
      bind(ctx, enemy, shot.memory.pull, shot.stun);
    }
  },
};
