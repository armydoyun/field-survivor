/** 화면에 필요한 것과 화면이 바깥에 부탁하는 일. app이 채우고 ui는 그리기만 한다. */
import type { CharacterData, MetaData, MetaId } from '../data/schema.ts';
import type { Settings } from '../data/settings.ts';
import type { CharacterId, GameState } from '../sim/types.ts';

export type ScreenName =
  'title' | 'select' | 'upgrade' | 'settings' | 'play' | 'choice' | 'pause' | 'result';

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
  /** 저장할 수 없는 환경이면 false */
  persistent: boolean;
}

export interface UiActions {
  openTitle(): void;
  openSelect(): void;
  openUpgrade(): void;
  openSettings(): void;
  back(): void;
  start(character?: CharacterId): void;
  buy(id: MetaId): void;
  /** direction 0은 Enter · 클릭: 켜고 끄거나 음량을 한 칸 돌린다. */
  adjust(key: SettingKey, direction: -1 | 0 | 1): void;
  choose(index: number): void;
  reroll(): void;
  resume(): void;
  quit(): void;
}
