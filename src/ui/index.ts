/** ui의 입구. 화면을 하나씩 띄우고 초점을 옮긴다. */
import type { Settings } from '../data/settings.ts';
import type { CharacterId, GuideId } from '../data/schema.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { startBoil } from './boil-beat.ts';
import { createHud } from './hud.ts';
import { createPenned } from './penned.ts';
import { discardScreen } from './screens/discard.ts';
import { selectScreen } from './screens/select.ts';
import { settingsScreen } from './screens/settings.ts';
import { stampsScreen } from './screens/stamps.ts';
import { titleScreen } from './screens/title.ts';
import { upgradeScreen } from './screens/upgrade.ts';
import { choiceScreen } from './screens/choice.ts';
import { pauseScreen } from './screens/pause.ts';
import { resultScreen } from './screens/result.ts';
import type { Art, ScreenData, ScreenName, SettingKey, UiActions } from './view.ts';

export type { Art, ScreenData, ScreenName, UiActions } from './view.ts';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type Ui = ReturnType<typeof createUi>;

function build(
  name: ScreenName,
  data: ScreenData,
  actions: UiActions,
  art: Art,
): HTMLElement | null {
  if (name === 'title') return titleScreen(data, actions, art);
  if (name === 'discard') return discardScreen(data, actions);
  if (name === 'select') return selectScreen(data, actions);
  if (name === 'upgrade') return upgradeScreen(data, actions);
  if (name === 'settings') return settingsScreen(data, actions);
  if (name === 'stamps') return stampsScreen(data, actions);
  const { state } = data;
  if (!state || name === 'play') return null;
  if (name === 'choice') return choiceScreen(state, data, actions, art.icon);
  if (name === 'pause') return pauseScreen(state, data, actions);
  return resultScreen(state, data, actions);
}

function buttons(screen: HTMLElement): HTMLButtonElement[] {
  return [...screen.querySelectorAll<HTMLButtonElement>('button:not([data-off])')];
}

/** 좌우로 값을 바꾸는 줄(설정 · 지면 · 캐릭터의 덧칠)이면 바꾸고 true */
function turnValue(line: HTMLButtonElement | undefined, turn: -1 | 1, actions: UiActions): boolean {
  const { adjust, stages, tierOf } = line?.dataset ?? {};
  if (adjust) actions.adjust(adjust as SettingKey, turn);
  else if (stages) actions.pickStage(turn);
  else if (tierOf) actions.pickTier(tierOf as CharacterId, turn);
  else return false;
  return true;
}

/** 1280×720 논리 크기의 stage 위에 화면을 하나씩 띄운다. */
export function createUi(stage: HTMLElement, actions: () => UiActions, art: Art, touch = false) {
  const hud = createHud(art.icon, touch ? () => actions().pause() : null);
  let screen: HTMLElement | null = null;
  let current: ScreenName | null = null;

  const pen = createPenned(art.pen);
  startBoil(stage);

  stage.style.setProperty('--grain', `url(${art.grain.url})`);
  stage.style.setProperty('--grain-size', `${art.grain.size}px`);
  stage.append(hud.root);
  pen(hud.root);
  return {
    show(name: ScreenName, data: ScreenData): void {
      // 같은 화면을 다시 그릴 때(구매, 설정 변경)는 초점이 있던 자리를 지킨다.
      const focused =
        screen && current === name
          ? buttons(screen).indexOf(document.activeElement as HTMLButtonElement)
          : -1;
      screen?.remove();
      screen = build(name, data, actions(), art);
      const arriving = current !== name;
      current = name;
      stage.dataset.screen = name;
      hud.root.hidden = data.state === null;
      if (!screen) return;
      // 새로 온 화면만 서서히 나타난다. 새로고침처럼 같은 화면을 다시 그릴 때는 바탕이 깜빡이지 않는다.
      screen.classList.toggle('arriving', arriving);
      screen.classList.toggle('calm', data.settings.reducedEffects);
      pen(screen);
      stage.append(screen);
      const target = buttons(screen)[focused] ?? screen.querySelector('[data-autofocus]');
      (target as HTMLElement | null)?.focus();
    },
    /**
     * WASD · 방향키. 설정 · 지면 · 캐릭터 줄에서 좌우는 값(지면, 덧칠 단계)을 바꾼다.
     * 초점을 옮겼으면 true
     */
    navigate(direction: Direction): boolean {
      if (!screen) return false;
      const list = buttons(screen);
      const index = list.indexOf(document.activeElement as HTMLButtonElement);
      const sideways = direction === 'left' || direction === 'right';
      const turn = direction === 'left' ? -1 : 1;
      if (sideways && turnValue(list[index], turn, actions())) return false;
      const step = direction === 'up' || direction === 'left' ? -1 : 1;
      const next = index < 0 ? 0 : (index + step + list.length) % list.length;
      list[next]?.focus();
      return next !== index && list[next] !== undefined;
    },
    notify(events: readonly GameEvent[], state: Readonly<GameState>): void {
      hud.notify(events, state);
      if (events.length > 0) pen(hud.root);
    },
    update(
      state: Readonly<GameState>,
      settings: Readonly<Settings>,
      waiting: boolean,
      guide: GuideId | null,
    ): void {
      if (hud.update(state, settings, waiting, guide)) pen(hud.root);
    },
  };
}
