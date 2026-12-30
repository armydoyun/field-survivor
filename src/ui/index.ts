import type { Settings } from '../data/settings.ts';
import type { GameState } from '../sim/types.ts';
import { createHud } from './hud.ts';
import { choiceScreen, pauseScreen, resultScreen, titleScreen } from './screens.ts';
import type { UiActions } from './screens.ts';

export type { UiActions } from './screens.ts';

export type ScreenName = 'title' | 'play' | 'choice' | 'pause' | 'result';

/** 1280×720 논리 크기의 stage 위에 화면을 하나씩 띄운다. */
export function createUi(stage: HTMLElement, actions: UiActions) {
  const hud = createHud();
  let screen: HTMLElement | null = null;

  function build(name: ScreenName, state: Readonly<GameState> | null): HTMLElement | null {
    if (name === 'title') return titleScreen(actions);
    if (!state || name === 'play') return null;
    if (name === 'choice') return choiceScreen(state, actions);
    return name === 'pause' ? pauseScreen(state, actions) : resultScreen(state, actions);
  }

  stage.append(hud.root);
  return {
    show(name: ScreenName, state: Readonly<GameState> | null): void {
      screen?.remove();
      screen = build(name, state);
      stage.dataset.screen = name;
      hud.root.hidden = name === 'title';
      if (!screen) return;
      stage.append(screen);
      screen.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    },
    update(state: Readonly<GameState>, settings: Readonly<Settings>, waiting: boolean): void {
      hud.update(state, settings, waiting);
    },
  };
}
