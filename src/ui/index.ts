/** ui의 입구. 화면을 하나씩 띄우고 초점을 옮긴다. */
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { buttons, moveFocus, startFocused } from './navigate.ts';
import type { Direction } from './navigate.ts';
import { startBoil } from './boil-beat.ts';
import { createHud } from './hud.ts';
import { bookScreen } from './screens/book.ts';
import { createPenned } from './penned.ts';
import { discardScreen } from './screens/discard.ts';
import { selectScreen } from './screens/select.ts';
import { settingsScreen } from './screens/settings.ts';
import { stampsScreen } from './screens/stamps.ts';
import { titleScreen } from './screens/title.ts';
import { upgradeScreen } from './screens/upgrade.ts';
import { choiceScreen } from './screens/choice.ts';
import { pauseScreen } from './screens/pause.ts';
import type { Picks } from './screens/owned-view.ts';
import { createTooltip } from './tooltip.ts';
import { resultScreen } from './screens/result.ts';
import type { Art, Hints, ScreenData, ScreenName, UiActions } from './view.ts';

export type { Art, ScreenData, ScreenName, UiActions } from './view.ts';

export type { Direction } from './navigate.ts';

export type Ui = ReturnType<typeof createUi>;

function build(
  name: ScreenName,
  data: ScreenData,
  actions: UiActions,
  art: Art,
  picks: Picks,
): HTMLElement | null {
  if (name === 'title') return titleScreen(data, actions, art);
  if (name === 'discard') return discardScreen(data, actions);
  if (name === 'select') return selectScreen(data, actions, art);
  if (name === 'upgrade') return upgradeScreen(data, actions);
  if (name === 'settings') return settingsScreen(data, actions);
  if (name === 'stamps') return stampsScreen(data, actions);
  if (name === 'book') return bookScreen(data, actions, art);
  const { state } = data;
  if (!state || name === 'play') return null;
  if (name === 'choice') return choiceScreen(state, data, actions, art);
  if (name === 'pause') return pauseScreen(state, data, actions, art.icon, picks);
  return resultScreen(state, data, actions, art);
}

/** 1280×720 논리 크기의 stage 위에 화면을 하나씩 띄운다. */
export function createUi(stage: HTMLElement, actions: () => UiActions, art: Art, touch = false) {
  let screen: HTMLElement | null = null;
  let current: ScreenName | null = null;
  /** 일시정지 화면에서 고른 것. 설정에 다녀와도 남는다. */
  const picks: Picks = { chosen: null };
  const tooltip = createTooltip({
    stage,
    screen: () => current,
    open(key) {
      picks.chosen = key;
      actions().inspect();
    },
  });
  const hud = createHud(art, tooltip.peek, touch ? () => actions().pause() : null, () =>
    actions().leavePractice(),
  );

  const pen = createPenned(art.pen);
  startBoil(stage);

  stage.style.setProperty('--grain', `url(${art.grain.url})`);
  stage.style.setProperty('--grain-size', `${art.grain.size}px`);
  stage.append(hud.root, tooltip.layer);
  pen(hud.root);
  pen(tooltip.layer);
  return {
    show(name: ScreenName, data: ScreenData): void {
      // 같은 화면을 다시 그릴 때(구매, 설정 변경)는 초점이 있던 자리를 지킨다.
      const focused =
        screen && current === name
          ? buttons(screen).indexOf(document.activeElement as HTMLButtonElement)
          : -1;
      screen?.remove();
      tooltip.hide();
      if (name !== 'pause' && name !== 'settings' && name !== 'book') picks.chosen = null;
      screen = build(name, data, actions(), art, picks);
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
    /** WASD · 방향키. 초점을 옮겼으면 true */
    navigate: (direction: Direction): boolean =>
      screen !== null && moveFocus(screen, direction, actions()),
    confirm: (): boolean => startFocused(actions()),
    notify(events: readonly GameEvent[], state: Readonly<GameState>): void {
      hud.notify(events, state);
      if (events.length > 0) pen(hud.root);
    },
    update(
      state: Readonly<GameState>,
      settings: Readonly<Settings>,
      waiting: boolean,
      hints: Hints,
    ): void {
      if (hud.update(state, settings, waiting, hints)) pen(hud.root);
      tooltip.update(state, settings.reducedEffects);
    },
  };
}
