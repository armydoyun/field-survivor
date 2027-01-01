/** 테이프: 무리와 나 사이의 바닥에 가로로 붙인다. 밟은 적은 한 번 멈칫한다(보스 제외). */
import { TICK } from '../../data/rules.ts';
import { TAPE } from '../../data/weapon-rules.ts';
import { angleBetween, distance } from '../geometry.ts';
import type { Enemy, SimContext, WeaponDef, WeaponStats, Zone } from '../types.ts';
import { crowds, emitFire, onBand } from './common.ts';

/** 붙은 방식. 옮겨 붙은 적에게서는 다시 옮지 않는다. */
const DIRECT = 1;
const PASSED = 2;

/** angle 쪽의 reach만큼 떨어진 무리 앞에, 그쪽을 가로막게 붙인다. */
function lay(ctx: SimContext, stats: Readonly<WeaponStats>, angle: number, reach: number): void {
  const { player, mods } = ctx.state;
  const out = Math.max(TAPE.near, reach * TAPE.between);
  const center = { x: player.x + Math.cos(angle) * out, y: player.y + Math.sin(angle) * out };
  const across = angle + Math.PI / 2;
  const zone = ctx.addZone({
    weapon: 'tape',
    kind: 'tape',
    x: center.x - (Math.cos(across) * stats.length) / 2,
    y: center.y - (Math.sin(across) * stats.length) / 2,
    shape: { type: 'band', angle: across, length: stats.length, width: stats.width },
    damage: stats.damage,
    life: stats.duration,
  });
  Object.assign(zone.memory, {
    hold: stats.stun,
    chain: stats.chain,
    snap: stats.snap * (1 + mods.damage),
  });
  emitFire(ctx, 'tape', center, angle);
}

/** 이 테이프에 처음 닿은 적만 붙는다. 붙은 것은 id를 칸 이름으로 적어 둔다. */
function stick(ctx: SimContext, zone: Zone, enemy: Enemy, how: number): void {
  if (enemy.rank === 'boss' || zone.memory[enemy.id] !== undefined) return;
  zone.memory[enemy.id] = how;
  const hold = zone.memory.hold * (enemy.rank === 'elite' ? TAPE.eliteRate : 1);
  // 올가미가 '붙어 있는 적'을 셀 때 읽는다.
  enemy.memory.taped = ctx.state.time + hold;
  ctx.damage(enemy, zone.damage, 'tape', { stun: hold });
}

/** 양면테이프: 바로 붙어 아직 멈춰 있는 적에게 닿은 적도 붙는다. */
function pass(ctx: SimContext, zone: Zone): void {
  const { enemies, time } = ctx.state;
  const sources = enemies.filter(
    (enemy) => zone.memory[enemy.id] === DIRECT && enemy.memory.taped > time,
  );
  for (const source of sources) {
    for (const other of ctx.near(source.x, source.y, source.radius)) {
      stick(ctx, zone, other, PASSED);
    }
  }
}

/** 박스 테이프: 떼어지며 붙었던 적 모두가 다친다. */
function peel(ctx: SimContext, zone: Zone): void {
  if (zone.shape.type !== 'band') return;
  for (const enemy of ctx.state.enemies) {
    if (zone.memory[enemy.id] !== undefined) ctx.damage(enemy, zone.memory.snap, 'tape');
  }
  const { angle, length, width } = zone.shape;
  ctx.emit({ type: 'peel', x: zone.x, y: zone.y, angle, length, width });
}

export const tape: WeaponDef = {
  id: 'tape',
  update(ctx, slot, stats) {
    if (slot.cooldown > 0) return;
    const { player } = ctx.state;
    const angles: number[] = [];
    for (const enemy of crowds(ctx, stats.range, TAPE.candidates, TAPE.crowd)) {
      if (angles.length >= stats.count) break;
      const angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
      if (angles.some((other) => angleBetween(angle, other) < TAPE.apart)) continue;
      angles.push(angle);
      lay(ctx, stats, angle, distance(player, enemy));
    }
    if (angles.length > 0) slot.cooldown = stats.interval;
  },
  updateZone(ctx, zone) {
    if (zone.kind !== 'tape') return;
    for (const enemy of onBand(ctx, zone)) stick(ctx, zone, enemy, DIRECT);
    if (zone.memory.chain > 0) pass(ctx, zone);
    // 다음 틱에 지워지므로 지금이 마지막이다.
    if (zone.memory.snap > 0 && zone.life <= TICK) peel(ctx, zone);
  },
};
