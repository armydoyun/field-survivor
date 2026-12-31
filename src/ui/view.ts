/** 화면에 필요한 것과 화면이 바깥에 부탁하는 일. app이 채우고 ui는 그리기만 한다. */
import type { CharacterData, MetaData, MetaId } from '../data/schema.ts';
import type { Settings } from '../data/settings.ts';
import type { CharacterId, GameState, StampId } from '../sim/types.ts';

export type ScreenName =
  | 'title'
  | 'select'
  | 'upgrade'
  | 'settings'
  | 'play'
  | 'choice'
  | 'pause'
  | 'result'
  /** 저장된 판을 접고 새로 시작할지 묻는다. */
  | 'discard';

export type SettingKey = keyof Settings;

export interface UpgradeRow {
  item: MetaData;
  level: number;
  /** 끝까지 올렸으면 null */
  price: number | null;
}

export interface Settlement {
  outcome: 'won' | 'dead' | 'quit';
  earned: number;
  /** 이 판으로 새로 풀린 캐릭터 이름 */
  unlocked: string[];
  /** 덧칠 단계 */
  tier: number;
  /** 이 판으로 처음 찍은 도장. 골드는 earned와 따로 STAMP_GOLD씩 받는다. */
  stamps: StampId[];
}

/** 저장되어 이어할 수 있는 판 */
export interface SavedView {
  time: number;
  level: number;
  character: string;
  tier: number;
  /** 접으면 받는 골드 */
  gold: number;
}

export interface ScreenData {
  /** 판과 관계없는 화면에서는 null */
  state: Readonly<GameState> | null;
  gold: number;
  records: { time: number; kills: number; loopBest: number; wins: number };
  characters: { data: CharacterData; unlocked: boolean; last: boolean }[];
  upgrades: UpgradeRow[];
  settings: Readonly<Settings>;
  settlement: Settlement | null;
  /** 제목 · discard 화면에서만 채운다. */
  saved: SavedView | null;
  /** 제목 화면에 한 번 보일 알림(규칙이 바뀐 판, 다른 탭이 이어받은 판) */
  notice: string | null;
  /** 저장할 수 없는 환경이면 false */
  persistent: boolean;
}

export interface UiActions {
  openTitle(): void;
  /** 저장된 판이 있으면 먼저 접을지 묻는다. */
  openSelect(): void;
  /** 저장된 판을 일시정지 상태로 연다. */
  continueRun(): void;
  /** 저장된 판을 접고 골드를 받은 뒤 캐릭터 선택으로 간다. */
  discardRun(): void;
  openUpgrade(): void;
  openSettings(): void;
  back(): void;
  /** 적지 않은 것은 마지막에 고른 대로 */
  start(character?: CharacterId, tier?: number): void;
  buy(id: MetaId): void;
  /** direction 0은 Enter · 클릭: 켜고 끄거나 음량을 한 칸 돌린다. */
  adjust(key: SettingKey, direction: -1 | 0 | 1): void;
  choose(index: number): void;
  reroll(): void;
  resume(): void;
  quit(): void;
}
