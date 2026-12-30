import { TICK } from '../../data/rules.ts';
import { weaponStats } from '../mods.ts';
import type { SimContext } from '../types.ts';
import { weaponDef } from '../weapons/index.ts';

export function updateWeapons(ctx: SimContext): void {
  for (const slot of ctx.state.weapons) {
    slot.cooldown = Math.max(0, slot.cooldown - TICK);
    weaponDef(slot.id).update(ctx, slot, weaponStats(slot, ctx.state.mods));
  }
}
