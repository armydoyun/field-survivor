/** 저장된 것과 지금 판에서 화면에 넘길 모양을 만든다. */
import { CHARACTERS, characterData } from '../data/characters.ts';
import { META } from '../data/meta.ts';
import { STAGES, stageData } from '../data/stages/index.ts';
import type { CharacterId, GameState, StageId } from '../sim/types.ts';
import type {
  BookTab,
  SavedView,
  ScreenData,
  ScreenName,
  Settlement,
  StageRow,
} from '../ui/view.ts';
import type { Archive } from './archive.ts';
import { bookView } from './book-view.ts';
import { allowedTier, isUnlocked, maxTier, openStages } from './unlocks.ts';
import { coatsOf } from './profile.ts';
import type { Profile } from './profile.ts';
import { priceOf } from './shop.ts';
import type { SavedRun } from './saved-run.ts';

/** 제목 화면의 알림 */
export const NOTICES = {
  taken: '하던 판은 다른 탭에서 이어 갔습니다.',
  refund: (gold: number) =>
    `게임이 바뀌어 하던 판을 이어할 수 없습니다. 거기까지의 골드 ${gold}을(를) 받았습니다.`,
} as const;

function savedView(run: SavedRun | null): SavedView | null {
  if (!run) return null;
  const { time, level, stage, character, tier, gold } = run.summary;
  const names = { stage: stageData(stage).name, character: characterData(character).name };
  return { time, level, tier, gold, ...names };
}

/** Game이 알려 주는 지금의 사정 */
export interface ScreenSource {
  screen: ScreenName;
  state: Readonly<GameState> | null;
  settlement: Settlement | null;
  /** 지금 고른 지면과 캐릭터 */
  stage: StageId;
  character: CharacterId;
  notice: string | null;
  touch: boolean;
  book: BookTab;
}

function stageRows(profile: Profile, chosen: StageId): StageRow[] {
  const open = openStages(profile);
  // 공개 전의 지면은 #debug로 그것을 골랐을 때만 줄에 나온다.
  return STAGES.filter((data) => !data.hidden || data.id === chosen).map((data) => {
    const cleared = Object.values(coatsOf(profile, data.id).tiers);
    return {
      data,
      unlocked: data.hidden || open.includes(data),
      chosen: data.id === chosen,
      cleared: cleared.length > 0 ? Math.max(...cleared) : null,
    };
  });
}

export function screenData(
  archive: Archive,
  { screen, state, settlement, stage, character, notice, touch, book }: ScreenSource,
): ScreenData {
  const { profile, persistent } = archive;
  const menu = screen === 'title' || screen === 'discard';
  return {
    saved: menu ? savedView(archive.saved()) : null,
    notice,
    touch,
    state,
    settlement,
    persistent,
    gold: profile.gold,
    records: profile.records,
    settings: profile.settings,
    stages: stageRows(profile, stage),
    characters: CHARACTERS.map((data) => ({
      data,
      unlocked: isUnlocked(profile, data),
      chosen: data.id === character,
      tier: allowedTier(profile, data.id, stage),
      maxTier: maxTier(profile, data.id, stage),
      cleared: coatsOf(profile, stage).tiers[data.id] ?? null,
    })),
    stamps: profile.stamps,
    firstChoice: profile.settings.notes && !profile.guides.includes('choice'),
    note: null,
    book: screen === 'book' ? bookView(profile, book) : null,
    fresh: profile.guides.length === 0 && profile.notes.length === 0,
    upgrades: META.map((item) => ({
      item,
      level: profile.upgrades[item.id] ?? 0,
      price: priceOf(profile, item),
    })),
  };
}
