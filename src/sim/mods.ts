/** 캐릭터 · 영구 강화 · 도구의 효과를 더한 배율. */
import { characterData } from '../data/characters.ts';
import { META } from '../data/meta.ts';
import { passiveBonus, passiveData } from '../data/passives.ts';
import type { Modifiers, PassiveSlot, RunConfig } from './types.ts';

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
