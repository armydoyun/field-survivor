/** 무기의 최종 수치: 레벨 + 완성형 + 배율. */
import type { WeaponData } from '../data/schema.ts';
import { EMPTY_STATS, weaponData } from '../data/weapons.ts';
import type { Modifiers, WeaponSlot, WeaponStats } from './types.ts';

/** 도구를 적용하기 전의 레벨별 수치 */
export function levelStats(data: WeaponData, level: number): WeaponStats {
  return Object.assign({ ...EMPTY_STATS }, ...data.levels.slice(0, level));
}

/** 도구와 영구 강화까지 적용한 최종 수치 */
export function weaponStats(slot: WeaponSlot, mods: Modifiers): WeaponStats {
  const data = weaponData(slot.id);
  const stats = levelStats(data, slot.level);
  const evolution = slot.evolution ? data.evolutions?.[slot.evolution] : undefined;
  if (evolution) Object.assign(stats, evolution.stats);
  stats.damage *= 1 + mods.damage;
  stats.interval *= 1 + mods.interval;
  for (const key of data.areaStats) stats[key] *= 1 + mods.area;
  for (const key of data.countStats) {
    if (!evolution?.locks?.includes(key)) stats[key] += mods.count;
  }
  return stats;
}
