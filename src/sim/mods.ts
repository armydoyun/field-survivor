import { characterData } from '../data/characters.ts';
import { META } from '../data/meta.ts';
import { passiveBonus, passiveData } from '../data/passives.ts';
import type { WeaponData } from '../data/schema.ts';
import { EMPTY_STATS, weaponData } from '../data/weapons.ts';
import type { Modifiers, PassiveSlot, RunConfig, WeaponSlot, WeaponStats } from './types.ts';

function emptyMods(): Modifiers {
  return {
    damage: 0,
    interval: 0,
    area: 0,
    count: 0,
    speed: 0,
    maxHp: 0,
    regen: 0,
    magnetRate: 0,
    magnetFlat: 0,
    trail: 0,
    loopDamage: 0,
    gold: 0,
    rerolls: 0,
    inkSlow: 0,
    echo: 0,
    loopCooldown: 0,
  };
}

function add(total: Modifiers, bonus: Partial<Modifiers>, times: number): void {
  for (const key of Object.keys(bonus) as (keyof Modifiers)[]) {
    total[key] += (bonus[key] ?? 0) * times;
  }
}

/** 캐릭터 + 영구 강화 + 도구. 비율끼리는 곱하지 않고 더한다. */
export function computeMods(config: RunConfig, passives: readonly PassiveSlot[]): Modifiers {
  const total = emptyMods();
  add(total, characterData(config.characterId).bonus, 1);
  for (const item of META) {
    add(total, item.perLevel, Math.min(config.meta[item.id] ?? 0, item.maxLevel));
  }
  for (const slot of passives) add(total, passiveBonus(passiveData(slot.id), slot.level), 1);
  return total;
}

/** 도구를 적용하기 전의 레벨별 수치 */
export function levelStats(data: WeaponData, level: number): WeaponStats {
  return Object.assign({ ...EMPTY_STATS }, ...data.levels.slice(0, level));
}

/** 도구와 영구 강화까지 적용한 최종 수치 */
export function weaponStats(slot: WeaponSlot, mods: Modifiers): WeaponStats {
  const data = weaponData(slot.id);
  const stats = levelStats(data, slot.level);
  if (slot.evolution) Object.assign(stats, data.evolutions?.[slot.evolution].stats);
  stats.damage *= 1 + mods.damage;
  stats.interval *= 1 + mods.interval;
  for (const key of data.areaStats) stats[key] *= 1 + mods.area;
  for (const key of data.countStats) stats[key] += mods.count;
  return stats;
}
