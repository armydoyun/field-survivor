/** 압정: 바닥에 놓고 밟으면 터진다. */
import { TACK } from '../../data/weapon-rules.ts';
import { TICK } from '../../data/rules.ts';
import type { SimContext, WeaponDef, WeaponStats, Zone } from '../types.ts';
import { blast, drawTo } from './common.ts';

/** 여러 개를 한 번에 놓을 때는 밟는 반경만큼 벌려 놓는다. */
function drop(ctx: SimContext, stats: Readonly<WeaponStats>, index: number): void {
  const { player } = ctx.state;
  const angle = (index * Math.PI * 2) / stats.count;
  const spread = stats.count > 1 ? TACK.trigger * 2 : 0;
  const zone = ctx.addZone({
    weapon: 'tack',
    kind: 'tack',
    x: player.x + Math.cos(angle) * spread,
    y: player.y + Math.sin(angle) * spread,
    shape: { type: 'circle', radius: TACK.trigger },
    damage: stats.damage,
    life: TACK.life,
  });
  Object.assign(zone.memory, { blast: stats.radius, shards: stats.shards, pull: stats.pull });
}

/** 압정 상자: 사방으로 튀는 파편 */
function scatter(ctx: SimContext, zone: Zone): void {
  for (let index = 0; index < zone.memory.shards; index += 1) {
    ctx.shoot({
      weapon: 'tack',
      x: zone.x,
      y: zone.y,
      radius: TACK.shardRadius,
      damage: zone.damage * TACK.shardRate,
      life: TACK.shardLife,
      pierce: TACK.shardPierce,
      angle: (index * Math.PI * 2) / zone.memory.shards,
      speed: TACK.shardSpeed,
    });
  }
}

function explode(ctx: SimContext, zone: Zone): void {
  zone.life = 0;
  blast(ctx, 'tack', zone, zone.memory.blast, zone.damage);
  scatter(ctx, zone);
}

export const tack: WeaponDef = {
  id: 'tack',
  update(ctx, slot, stats) {
    if (slot.cooldown > 0) return;
    slot.cooldown = stats.interval;
    for (let index = 0; index < stats.count; index += 1) drop(ctx, stats, index);
    const laid = ctx.state.zones.filter((zone) => zone.kind === 'tack' && zone.life > 0);
    for (const zone of laid.slice(0, Math.max(0, laid.length - stats.limit))) zone.life = 0;
  },
  updateZone(ctx, zone) {
    if (zone.kind !== 'tack') return;
    // 자석 압정: 당기는 시간이 끝나면 터진다.
    if (zone.memory.fuse > 0) {
      zone.memory.fuse -= TICK;
      for (const enemy of ctx.near(zone.x, zone.y, zone.memory.pull)) {
        drawTo(enemy, zone, TACK.pullSpeed * TICK);
      }
      if (zone.memory.fuse <= 0) explode(ctx, zone);
      return;
    }
    if (zone.lifeTotal - zone.life < TACK.arm) return;
    if (ctx.near(zone.x, zone.y, TACK.trigger).length === 0) return;
    if (zone.memory.pull > 0) zone.memory.fuse = TACK.pullTime;
    else explode(ctx, zone);
  },
};
