/** 레벨업 선택 화면. */
import { WEAPONS } from '../../data/weapons.ts';
import type { GameState } from '../../sim/types.ts';
import { cardText, isFinal } from '../cards.ts';
import { button, h } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import { noteCard } from '../note.ts';
import { skipButton } from '../practice-card.ts';
import type { Art, ScreenData, UiActions } from '../view.ts';

const ICON_SIZE = 96;

/** 처음 카드를 받은 사람에게 완성형까지 알려 준다. */
function firstHint(): HTMLElement {
  const top = WEAPONS[0].levels.length;
  const text = `첫 카드입니다. 무기를 Lv${top}까지 키우면 완성형 두 갈래 중 하나를 고를 수 있습니다.`;
  return h('p', { class: 'coach-line' }, text);
}

export function choiceScreen(
  state: Readonly<GameState>,
  { firstChoice, touch, note }: ScreenData,
  actions: UiActions,
  art: Art,
): HTMLElement {
  const cards = (state.choices ?? []).map((choice, index) => {
    const { badge, title, change, text } = cardText(choice);
    return h(
      'button',
      {
        class: isFinal(choice) ? 'card evolve' : 'card',
        onClick: () => actions.choose(index),
      },
      h('span', { class: 'key' }, String(index + 1)),
      h('span', { class: 'badge' }, badge),
      art.icon(choice, ICON_SIZE),
      h('strong', {}, title),
      h('span', { class: 'change' }, change),
      ...(text ? [h('span', { class: 'text' }, text)] : []),
    );
  });
  const { rerolls, level } = state.player;
  const again = button(`${withKey('새로고침', 'R', touch)} · ${rerolls}번 남음`, () =>
    actions.reroll(),
  );
  // disabled면 눌러도 알 수 없다. 흐리게만 두고 방향키는 건너뛴다.
  if (rerolls <= 0) {
    again.setAttribute('aria-disabled', 'true');
    again.dataset.off = 'true';
  }
  return h(
    'section',
    { class: 'screen veil choice' },
    h('h2', {}, `레벨 ${level}`),
    h(
      'p',
      { class: 'dim' },
      touch ? '하나를 고르세요.' : '하나를 고르세요. 숫자 키로도 고를 수 있습니다.',
    ),
    h('div', { class: 'cards' }, ...cards),
    again,
    ...(firstChoice ? [firstHint()] : []),
    ...(note ? [noteCard(note, art.foe)] : []),
    ...(state.practice ? [skipButton(touch, () => actions.leavePractice())] : []),
  );
}
