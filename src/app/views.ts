/** 저장된 것과 지금 판에서 화면에 넘길 모양을 만든다. */
import { CHARACTERS } from '../data/characters.ts';
import { META } from '../data/meta.ts';
import type { GameState } from '../sim/types.ts';
import type { ScreenData, Settlement } from '../ui/view.ts';
import { isUnlocked, priceOf } from './profile.ts';
import type { Profile } from './profile.ts';

export function screenData(
  profile: Profile,
  state: Readonly<GameState> | null,
  settlement: Settlement | null,
  persistent: boolean,
): ScreenData {
  return {
    state,
    settlement,
    persistent,
    gold: profile.gold,
    records: profile.records,
    settings: profile.settings,
    characters: CHARACTERS.map((data) => ({
      data,
      unlocked: isUnlocked(profile, data),
      last: data.id === profile.character,
    })),
    upgrades: META.map((item) => ({
      item,
      level: profile.upgrades[item.id] ?? 0,
      price: priceOf(profile, item),
    })),
  };
}
