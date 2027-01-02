/** 화면에 필요한 것과 화면이 바깥에 부탁하는 일. app이 채우고 ui는 그리기만 한다. */
import type {
  CharacterData,
  GuideId,
  MetaData,
  MetaId,
  NoteId,
  StageData,
} from '../data/schema.ts';
import type { Settings } from '../data/settings.ts';
import type { CharacterId, Choice, FoeId, GameState, StageId, StampId } from '../sim/types.ts';
import type { FoeStatusId, ItemId, MyStatusId } from '../data/schema.ts';

export type ScreenName =
  | 'title'
  | 'select'
  | 'upgrade'
  | 'book'
  | 'settings'
  | 'play'
  | 'choice'
  | 'pause'
  | 'result'
  /** 도장첩 */
  | 'stamps'
  /** 저장된 판을 접고 새로 시작할지 묻는다. */
  | 'discard';

/** 선택지의 그림을 size(논리 px) 크기로 만들어 준다. app이 render의 것을 넘긴다. */
export type MakeIcon = (choice: Choice, size: number) => HTMLElement;

/** 요소에 입히는 펜 그림의 모양. render/chrome/이 그린다. */
export type PenShape =
  | 'frame'
  | 'filled'
  | 'bold'
  | 'faint'
  | 'focus'
  | 'ring'
  | 'dot'
  | 'bar'
  | 'stamp'
  | 'blank'
  | 'gauge'
  | 'hatch'
  | 'title'
  | 'wash'
  | 'pip'
  | 'pip-full'
  | 'hollow';

/** width × height(논리 px)인 요소에 맞는 그림을 canvas에 그리고, 요소의 한가운데에 오게 자리를 잡는다. */
export type DrawPen = (
  canvas: HTMLCanvasElement,
  drawing: {
    shape: PenShape;
    width: number;
    height: number;
    color: string;
    seed: number;
    frame?: number;
    lettering?: { text: string; font: string; spacing: number };
  },
) => void;

/** render가 그려 주는 그림. ui는 놓을 자리만 정한다. */
export interface Art {
  icon: MakeIcon;
  pen: DrawPen;
  /** 캐릭터의 초상: 게임 안의 내 점에 소품을 얹은 그림(size × size 논리 px) */
  portrait(character: CharacterId, size: number): HTMLElement;
  /** 적 · 보스의 그림(size × size 논리 px) */
  foe(id: FoeId, size: number): HTMLElement;
  /** 상태 표시 · 문구 아이템의 그림 */
  mark(id: FoeStatusId | MyStatusId | ItemId, size: number): HTMLElement;
  /** 이번 판의 낙서를 그린 그림 한 장(1240×1000) */
  doodle(
    state: Readonly<GameState>,
    caption: string,
    settings: Readonly<Settings>,
  ): HTMLCanvasElement;
  /** 이어 붙이는 종이 결 그림의 주소와 한 장의 크기(px) */
  grain: { url: string; size: number };
  /** 제목 화면의 그림을 처음부터 다시 시작해 돌려준다. */
  title(settings: Readonly<Settings>): HTMLElement;
}

/** 설정 화면의 한 줄. allNumbers는 damageNumbers 줄이 함께 바꾼다. */
export type SettingKey = Exclude<keyof Settings, 'allNumbers'>;

/** 지금 띄울 첫 판 안내 한 줄과 쪽지. 고르는 것은 app */
export interface Hints {
  guide: GuideId | null;
  note: NoteId | null;
}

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
  /** 이 승리로 새로 고를 수 있게 된 덧칠 단계. 없으면 null */
  openedTier: number | null;
  /** 이 승리로 처음 열린 지면의 이름 */
  stages: string[];
  /** 이 판의 도장으로 새로 풀린 선 색 이름 */
  inks: string[];
}

export interface StageRow {
  data: StageData;
  unlocked: boolean;
  /** 지금 고른 지면 */
  chosen: boolean;
  /** 여기서 이긴 가장 높은 덧칠 단계. 아직 못 이겼으면 null */
  cleared: number | null;
}

/** 덧칠은 고른 지면의 것 */
export interface CharacterRow {
  data: CharacterData;
  unlocked: boolean;
  /** 지금 고른 캐릭터. 잠긴 것도 고를 수 있다. */
  chosen: boolean;
  /** 지금 이 캐릭터로 시작하면 쓰는 덧칠 단계 */
  tier: number;
  /** 고를 수 있는 가장 높은 단계 */
  maxTier: number;
  /** 이긴 가장 높은 단계. 아직 못 이겼으면 null */
  cleared: number | null;
}

/** 저장되어 이어할 수 있는 판 */
export interface SavedView {
  time: number;
  level: number;
  stage: string;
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
  stages: StageRow[];
  characters: CharacterRow[];
  /** 찍은 도장 */
  stamps: readonly StampId[];
  /** 아직 카드를 골라 본 적이 없다(첫 판 안내). */
  firstChoice: boolean;
  /** 본 안내와 쪽지가 하나도 없다. */
  fresh: boolean;
  /** 이 화면에 함께 띄울 쪽지(완성형 카드 · 덧칠) */
  note: NoteId | null;
  upgrades: UpgradeRow[];
  /** 도감 화면에서만 채운다. */
  book: BookView | null;
  settings: Readonly<Settings>;
  settlement: Settlement | null;
  /** 제목 · discard 화면에서만 채운다. */
  saved: SavedView | null;
  /** 제목 화면에 한 번 보일 알림(규칙이 바뀐 판, 다른 탭이 이어받은 판) */
  notice: string | null;
  /** 손가락 기기인가. 키 안내를 빼거나 터치 말로 바꾼다. */
  touch: boolean;
  /** 저장할 수 없는 환경이면 false */
  persistent: boolean;
}

/** 도감의 갈피 */
export type BookTab = 'foe' | 'boss' | 'weapon' | 'passive' | 'character' | 'other';

export interface BookEntry {
  id: FoeId;
  name: string;
  /** 만난 적이 있다 */
  met: boolean;
  /** 지금까지 지운 수 */
  count: number;
  /** 어느 지면에서 언제 나오는가 */
  where: readonly { stage: string; from: number }[];
}

export interface BookView {
  tab: BookTab;
  /** 적 · 보스 갈피의 것. 공개하지 않은 지면에만 나오는 것은 없다. */
  pages: Record<'foe' | 'boss', BookEntry[]>;
}

export interface UiActions {
  openBook(): void;
  bookTab(tab: BookTab): void;
  /** 도감에서 다른 항목을 펼쳤다(소리만) */
  leafBook(): void;
  openTitle(): void;
  /** 저장된 판이 있으면 먼저 접을지 묻는다. */
  openSelect(): void;
  /** 제목의 '시작'. 처음 켠 사람에게는 연습장이 먼저 열린다. */
  begin(): void;
  openPractice(): void;
  /** 연습장의 건너뛰기. 연습 중이 아니면 아무 일도 없다. */
  leavePractice(): void;
  /** 저장된 판을 일시정지 상태로 연다. */
  continueRun(): void;
  /** 저장된 판을 접고 골드를 받은 뒤 캐릭터 선택으로 간다. */
  discardRun(): void;
  openUpgrade(): void;
  openStamps(): void;
  /** 캐릭터 선택에서 열린 지면을 한 칸 옮긴다. 0은 Enter · 클릭: 다음 것으로 돌린다. */
  pickStage(direction: -1 | 0 | 1): void;
  /** 그 지면으로 바로 바꾼다. 잠긴 지면이면 그대로다. */
  setStage(stage: StageId): void;
  /** 캐릭터 선택에서 카드를 고른다. 판은 시작하지 않는다. */
  pickCharacter(character: CharacterId): void;
  /** 캐릭터 선택에서 덧칠 단계를 한 칸 바꾼다. */
  pickTier(character: CharacterId, direction: -1 | 1): void;
  /** 그 단계로 바로 바꾼다. 안 열린 단계면 그대로다. */
  setTier(character: CharacterId, tier: number): void;
  openSettings(): void;
  /** 본 안내와 쪽지를 잊어 처음부터 다시 보인다. */
  resetNotes(): void;
  back(): void;
  /** 적지 않은 것은 마지막에 고른 대로 */
  start(character?: CharacterId, tier?: number): void;
  buy(id: MetaId): void;
  /** direction 0은 Enter · 클릭: 켜고 끄거나 음량을 한 칸 돌린다. */
  adjust(key: SettingKey, direction: -1 | 0 | 1): void;
  /** index번째 선택지로 바로 바꾼다(음량은 0 ~ 10칸). 잠긴 것이면 그대로다. */
  setSetting(key: SettingKey, index: number): void;
  choose(index: number): void;
  reroll(): void;
  /** 화면의 일시정지 버튼(손가락 기기) */
  pause(): void;
  resume(): void;
  /** 가진 것을 누른 것. 판 도중이면 멈추고, 일시정지 화면에서는 누르는 소리만 난다. */
  inspect(): void;
  quit(): void;
  /** 낙서를 PNG 파일로 내려받는다. */
  saveDoodle(picture: HTMLCanvasElement): void;
}
