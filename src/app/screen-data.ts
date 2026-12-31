/** 저장된 것과 지금 판에서 화면에 넘길 모양을 만든다. */
import { CHARACTERS, characterData } from '../data/characters.ts';
import { META } from '../data/meta.ts';
import type { GameState } from '../sim/types.ts';
import type { SavedView, ScreenData, Settlement } from '../ui/view.ts';
import type { Archive } from './archive.ts';
import { allowedTier, isUnlocked, maxTier } from './unlocks.ts';
import { priceOf } from './shop.ts';
import type { SavedRun } from './saved-run.ts';

/** 제목 화면의 알림 */
export const NOTICES = {
  taken: '하던 판은 다른 탭에서 이어 갔습니다.',
  refund: (gold: number) =>
    `게임이 바뀌어 하던 판을 이어할 수 없습니다. 거기까지의 골드 ${gold}을(를) 받았습니다.`,
} as const;

export function savedView(run: SavedRun | null): SavedView | null {
  if (!run) return null;
  const { time, level, character, tier, gold } = run.summary;
  return { time, level, tier, gold, character: characterData(character).name };
}

type FromGame = Pick<ScreenData, 'saved' | 'notice' | 'touch'>;

export function screenData(
  { profile, persistent }: Archive,
  state: Readonly<GameState> | null,
  settlement: Settlement | null,
  extra: FromGame,
): ScreenData {
  return {
    ...extra,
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
      tier: allowedTier(profile, data.id, profile.tier),
      maxTier: maxTier(profile, data.id),
      cleared: profile.tiers[data.id] ?? null,
    })),
    stamps: profile.stamps,
    firstChoice: !profile.guides.includes('choice'),
    upgrades: META.map((item) => ({
      item,
      level: profile.upgrades[item.id] ?? 0,
      price: priceOf(profile, item),
    })),
  };
}
