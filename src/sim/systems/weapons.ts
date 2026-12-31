/** 무기의 틱: 재사용을 줄이고 무기 파일을 부른다. */
import { TICK } from '../../data/rules.ts';
import { weaponStats } from '../weapon-stats.ts';
import type { SimContext } from '../types.ts';
import { weaponDef } from '../weapons/index.ts';

/** 범위는 무기의 update에서도 updateZone에서도 옮길 수 있으므로, 둘보다 먼저 자리를 적어 둔다. */
function rememberZones(ctx: SimContext): void {
  for (const zone of ctx.state.zones) {
    zone.px = zone.x;
    zone.py = zone.y;
  }
}

export function updateWeapons(ctx: SimContext): void {
  rememberZones(ctx);
  for (const slot of ctx.state.weapons) {
    slot.cooldown = Math.max(0, slot.cooldown - TICK);
    weaponDef(slot.id).update(ctx, slot, weaponStats(slot, ctx.state.mods));
  }
}
