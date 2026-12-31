/** 캐릭터 선택 화면. */
import { bossData } from '../../data/bosses.ts';
import { weaponData } from '../../data/weapons.ts';
import { button, h } from '../dom.ts';
import type { ScreenData, UiActions } from '../view.ts';

export function selectScreen(data: ScreenData, actions: UiActions): HTMLElement {
  const cards = data.characters.map(({ data: character, unlocked, last }) => {
    const condition = character.unlockedBy
      ? `「${bossData(character.unlockedBy).name}」을(를) 처치하면 풀립니다.`
      : '';
    const card = h(
      'button',
      {
        class: unlocked ? 'card' : 'card locked',
        onClick: () => actions.start(character.id),
      },
      ...(unlocked ? [] : [h('span', { class: 'badge' }, '잠김')]),
      h('strong', {}, character.name),
      h('span', { class: 'change' }, `시작 무기: ${weaponData(character.weapon).name}`),
      h('span', { class: 'text' }, unlocked ? character.text : condition),
    );
    card.setAttribute('aria-disabled', String(!unlocked));
    if (last) card.dataset.autofocus = 'true';
    return card;
  });
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '캐릭터 선택'),
    h('p', { class: 'dim' }, '방향키로 고르고 Enter로 시작합니다.'),
    h('div', { class: 'cards' }, ...cards),
    button('뒤로 (ESC)', () => actions.back()),
  );
}
