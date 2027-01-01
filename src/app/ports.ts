/** app이 render · audio · ui에 기대하는 모양. 시험은 이 모양의 가짜를 끼운다. */
import type { UiSoundName } from '../audio/ui-sounds.ts';
import type { Settings } from '../data/settings.ts';
import type { StageId } from '../data/schema.ts';
import type { GameEvent, GameState, Input, Point } from '../sim/types.ts';
import type { ScreenData, ScreenName } from '../ui/view.ts';
import type { PointerControl } from './pointer.ts';
import type { SaveStore } from './storage.ts';

/** app이 render에 기대하는 것. 2B는 이 모양을 지키며 속을 바꾼다. */
export interface RenderPort {
  /** scale: 논리 1px이 실제 화면의 몇 픽셀인지 */
  resize(scale: number): void;
  /** 새 판. 남은 연출을 지운다. */
  reset(): void;
  /** step · choose · reroll 직후마다 한 번 */
  consume(events: readonly GameEvent[], state: Readonly<GameState>, settings: Settings): void;
  /** 연출 시계를 실제 시간만큼 돌린다. 일시정지 중에는 불리지 않는다. */
  advance(dt: number): void;
  /** 가리면 안 되는 연출이 돌고 있는가. 선택 카드가 잠깐 기다린다. */
  isBusy(): boolean;
  /** goal: 짧게 눌러 정한 목적지(세계 좌표) */
  draw(
    state: Readonly<GameState>,
    alpha: number,
    settings: Settings,
    goal: Readonly<Point> | null,
  ): void;
}

/** app이 audio에 기대하는 것. 2B는 src/audio 안에서 이 모양을 지키며 속을 채운다. */
export interface AudioPort {
  /** 첫 키 입력이나 클릭 때 한 번 부른다. 브라우저는 그 전에 소리를 막는다. */
  unlock(): void;
  consume(events: readonly GameEvent[], state: Readonly<GameState>): void;
  /** 화면에서 누르고 고를 때의 소리 */
  ui(name: UiSoundName): void;
  /** 시작할 때, 소리 설정이 바뀔 때, F9로 숨기거나 되돌릴 때. muted면 설정과 관계없이 조용하다. */
  configure(settings: Settings, muted: boolean): void;
}

export interface GameDeps {
  renderer: RenderPort;
  audio: AudioPort;
  show(name: ScreenName, data: ScreenData): void;
  /** 판에서 일어난 일 가운데 화면이 알릴 것(도장 상자) */
  notify?(events: readonly GameEvent[], state: Readonly<GameState>): void;
  readInput(): Input;
  /** 마우스로 정한 이동. 화면이 바뀌거나 멈칫하면 버린다. */
  pointer?: Pick<PointerControl, 'goal' | 'dropGoal' | 'release'>;
  store: SaveStore;
  /** 손가락 기기인가. 키 안내를 뺀다. */
  touch?: boolean;
  /** 고른 것과 관계없이 새 판에 쓰는 지면(#debug) */
  stage?: StageId | null;
}
