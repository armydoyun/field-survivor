/** 영구 강화의 값과 구매. */
import { META } from '../data/meta.ts';
import type { MetaData, MetaId } from '../data/schema.ts';
import type { Profile } from './profile.ts';

/** 다음 레벨의 값. 끝까지 올렸으면 null */
export function priceOf(profile: Profile, item: MetaData): number | null {
  const level = profile.upgrades[item.id] ?? 0;
  return level < item.maxLevel ? item.prices[level] : null;
}

/** 살 수 있으면 사고 true */
export function buy(profile: Profile, id: MetaId): boolean {
  const item = META.find((entry) => entry.id === id);
  const price = item ? priceOf(profile, item) : null;
  if (price === null || profile.gold < price) return false;
  profile.gold -= price;
  profile.upgrades[id] = (profile.upgrades[id] ?? 0) + 1;
  return true;
}
