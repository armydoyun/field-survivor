/** 레벨업 선택 화면. */
import type { GameState } from '../../sim/types.ts';
import { cardText } from '../cards.ts';
import { button, h } from '../dom.ts';
import type { UiActions } from '../view.ts';

export function choiceScreen(state: Readonly<GameState>, actions: UiActions): HTMLElement {
  const cards = (state.choices ?? []).map((choice, index) => {
    const { badge, title, change, text } = cardText(choice);
    return h(
      'button',
      { class: `card ${choice.kind}`, onClick: () => actions.choose(index) },
      h('span', { class: 'key' }, String(index + 1)),
      h('span', { class: 'badge' }, badge),
      h('strong', {}, title),
      h('span', { class: 'change' }, change),
      h('span', { class: 'text' }, text),
    );
  });
  const { rerolls, level } = state.player;
  const again = button(`새로고침 (R) · ${rerolls}번 남음`, () => actions.reroll());
  again.disabled = rerolls <= 0;
  return h(
    'section',
    { class: 'screen veil' },
    h('h2', {}, `레벨 ${level}`),
    h('p', { class: 'dim' }, '하나를 고르세요. 숫자 키로도 고를 수 있습니다.'),
    h('div', { class: 'cards' }, ...cards),
    again,
  );
}
