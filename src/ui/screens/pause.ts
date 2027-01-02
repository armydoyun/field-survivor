/** 일시정지 화면: 가진 것의 목록과 설명(owned-view.ts), 계속 · 설정 · 포기. */
import { stageData } from '../../data/stages/index.ts';
import type { GameState } from '../../sim/types.ts';
import { button, h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { MakeIcon, ScreenData, UiActions } from '../view.ts';
import { coatText } from './notes.ts';
import { ownedView } from './owned-view.ts';
import type { Picks } from './owned-view.ts';

export function pauseScreen(
  state: Readonly<GameState>,
  { touch }: ScreenData,
  actions: UiActions,
  makeIcon: MakeIcon,
  picks: Picks,
): HTMLElement {
  const { hp, maxHp, level } = state.player;
  const { tier, stage } = state.config;
  const coat = tier > 0 ? [h('p', { class: 'small' }, `덧칠 ${tier} · ${coatText(tier)}`)] : [];
  return h(
    'section',
    { class: 'screen veil pause' },
    h('h2', {}, '일시정지'),
    h(
      'p',
      { class: 'dim' },
      `${stageData(stage).name} · 레벨 ${level} · 체력 ${Math.ceil(hp)} / ${maxHp}`,
    ),
    ...coat,
    ownedView(state, picks, actions, makeIcon),
    h(
      'div',
      { class: 'row' },
      primary(withKey('계속', 'ESC', touch), () => actions.resume()),
      button('설정', () => actions.openSettings()),
      button('도감', () => actions.openBook()),
      button('포기', () => actions.quit()),
    ),
  );
}
