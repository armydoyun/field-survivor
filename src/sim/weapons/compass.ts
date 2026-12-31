/** 컴퍼스: 둘레를 도는 바늘. */
import { COMPASS } from '../../data/weapon-rules.ts';
import { TICK } from '../../data/rules.ts';
import type { SimContext, WeaponDef, WeaponStats, Zone } from '../types.ts';

/** 바늘 수를 맞춘다. 남는 것은 지우고 모자란 만큼 만든다. */
function needles(ctx: SimContext, total: number): Zone[] {
  const { state } = ctx;
  const owned = state.zones.filter((zone) => zone.weapon === 'compass' && zone.life > 0);
  for (const zone of owned.slice(total)) zone.life = 0;
  const list = owned.slice(0, total);
  while (list.length < total) {
    const zone = ctx.addZone({
      weapon: 'compass',
      kind: 'needle',
      x: state.player.x,
      y: state.player.y,
      shape: { type: 'circle', radius: COMPASS.needle },
      damage: 0,
      life: COMPASS.life,
    });
    zone.memory.fresh = 1;
    list.push(zone);
  }
  return list;
}

/** 같은 적은 겹마다 interval에 한 번만 맞는다. */
function stab(ctx: SimContext, needle: Zone, ring: number, stats: Readonly<WeaponStats>): void {
  const { state } = ctx;
  const key = `needle${ring}`;
  for (const enemy of ctx.near(needle.x, needle.y, COMPASS.needle)) {
    if ((enemy.memory[key] ?? 0) > state.time) continue;
    enemy.memory[key] = state.time + stats.interval;
    ctx.damage(enemy, stats.damage, 'compass', { push: stats.push, from: state.player });
  }
}

export const compass: WeaponDef = {
  id: 'compass',
  update(ctx, slot, stats) {
    const { player } = ctx.state;
    slot.memory.angle = ((slot.memory.angle ?? 0) + stats.speed * TICK) % (Math.PI * 2);
    const list = needles(ctx, stats.count * stats.rings);
    list.forEach((needle, index) => {
      const ring = Math.floor(index / stats.count);
      const reach = ring === 0 ? stats.radius : stats.radius * COMPASS.innerRate;
      // 안쪽 겹은 거꾸로 돈다.
      const turn = ring === 0 ? slot.memory.angle : -slot.memory.angle;
      const angle = turn + ((index % stats.count) * Math.PI * 2) / stats.count;
      needle.x = player.x + Math.cos(angle) * reach;
      needle.y = player.y + Math.sin(angle) * reach;
      // 새 바늘은 몸에서 날아오는 것처럼 보이지 않게 직전 자리도 맞춘다.
      if (needle.memory.fresh) Object.assign(needle, { px: needle.x, py: needle.y });
      needle.memory.fresh = 0;
      needle.damage = stats.damage;
      needle.life = COMPASS.life;
      stab(ctx, needle, ring, stats);
    });
  },
};
