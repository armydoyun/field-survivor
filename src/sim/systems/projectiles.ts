/** 내 발사체와 내 범위의 틱. */
import { TICK } from '../../data/rules.ts';
import type { Shot, SimContext } from '../types.ts';
import { weaponDef } from '../weapons/index.ts';

function strike(ctx: SimContext, shot: Shot): void {
  for (const enemy of ctx.nearest(shot.x, shot.y, shot.radius, Infinity)) {
    if (shot.life <= 0) return;
    if (shot.hitIds.includes(enemy.id)) continue;
    shot.hitIds.push(enemy.id);
    const from = { x: shot.x - shot.vx, y: shot.y - shot.vy };
    ctx.damage(enemy, shot.damage, shot.weapon, { push: shot.push, stun: shot.stun, from });
    if (shot.pierce > 0) shot.pierce -= 1;
    else shot.life = 0;
    // 튕기거나 터지는 무기는 여기서 life를 되살리거나 범위를 만든다.
    weaponDef(shot.weapon).onHit?.(ctx, shot, enemy);
  }
}

export function updateShots(ctx: SimContext): void {
  const { state } = ctx;
  for (const shot of [...state.shots]) {
    shot.px = shot.x;
    shot.py = shot.y;
    weaponDef(shot.weapon).steer?.(ctx, shot);
    shot.x += shot.vx * TICK;
    shot.y += shot.vy * TICK;
    shot.life -= TICK;
    if (shot.life > 0) strike(ctx, shot);
  }
  state.shots = state.shots.filter((shot) => shot.life > 0);
}

export function updateZones(ctx: SimContext): void {
  const { state } = ctx;
  for (const zone of [...state.zones]) {
    zone.life -= TICK;
    zone.timer = Math.max(0, zone.timer - TICK);
    if (zone.life > 0) weaponDef(zone.weapon).updateZone?.(ctx, zone);
  }
  state.zones = state.zones.filter((zone) => zone.life > 0);
}
