/** 캐릭터 선택 화면: 지면 줄, 캐릭터 카드 한 줄, 고른 캐릭터의 패널, 뒤로. */
import { button, h } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import { noteCard } from '../note.ts';
import type { Art, ScreenData, UiActions } from '../view.ts';
import { characterCard } from './character-card.ts';
import { characterPanel } from './character-panel.ts';
import { stageLine } from './select-stage.ts';

export function selectScreen(data: ScreenData, actions: UiActions, art: Art): HTMLElement {
  const { characters, touch, note } = data;
  const { portrait } = art;
  const chosen = characters.find((row) => row.chosen) ?? characters[0];
  const roster = h(
    'div',
    { class: 'roster' },
    ...characters.map((row) => characterCard(row, actions, portrait, touch)),
  );
  roster.dataset.row = 'characters';
  return h(
    'section',
    { class: 'screen solid select' },
    h('h2', {}, '캐릭터 선택'),
    stageLine(data, chosen, actions),
    roster,
    characterPanel(chosen, actions, portrait, touch),
    button(withKey('뒤로', 'ESC', touch), () => actions.back()),
    ...(note ? [noteCard(note, art.foe)] : []),
  );
}
