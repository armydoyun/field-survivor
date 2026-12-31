/** 캐릭터 선택 화면: 위아래로 캐릭터, 좌우로 덧칠 단계를 고른다. */
import { bossData } from '../../data/bosses.ts';
import { weaponData } from '../../data/weapons.ts';
import { button, h } from '../dom.ts';
import type { CharacterRow, ScreenData, UiActions } from '../view.ts';
import { coatText } from './notes.ts';

/** 마우스로 누르는 ◀ ▶. 줄을 누른 것(시작)으로 번지지 않게 막는다. 키보드는 좌우 키를 쓴다. */
function arrow(label: string, turn: () => void): HTMLElement {
  const element = h('span', { class: 'arrow' }, label);
  element.addEventListener('click', (event) => {
    event.stopPropagation();
    turn();
  });
  return element;
}

function coatPicker({ data, tier, maxTier }: CharacterRow, actions: UiActions): HTMLElement {
  if (maxTier === 0) return h('span', { class: 'coat none' }, '덧칠: 이기면 열립니다');
  const turn = (direction: -1 | 1) => () => actions.pickTier(data.id, direction);
  return h(
    'span',
    { class: 'coat' },
    arrow('◀', turn(-1)),
    h('b', {}, tier === 0 ? '덧칠 없음' : `덧칠 ${tier}`),
    arrow('▶', turn(1)),
  );
}

/** 이긴 가장 높은 단계를 도장으로 찍어 보인다. */
function seal({ cleared }: CharacterRow): HTMLElement {
  if (cleared === null) return h('span', { class: 'seal empty' });
  return h('span', { class: 'seal' }, cleared === 0 ? '승리' : `덧칠 ${cleared}`);
}

function characterLine(row: CharacterRow, actions: UiActions): HTMLButtonElement {
  const { data: character, unlocked, last, tier } = row;
  const condition = character.unlockedBy
    ? `「${bossData(character.unlockedBy).name}」을(를) 처치하면 풀립니다.`
    : '';
  const about = h(
    'span',
    { class: 'about' },
    h('b', {}, `시작 무기: ${weaponData(character.weapon).name}`),
    h('span', {}, unlocked ? character.text : condition),
    ...(unlocked && tier > 0 ? [h('span', { class: 'rules' }, coatText(tier))] : []),
  );
  const line = h(
    'button',
    {
      class: unlocked ? 'line character' : 'line character locked',
      onClick: () => actions.start(character.id, tier),
    },
    h('strong', {}, unlocked ? character.name : `${character.name} (잠김)`),
    about,
    ...(unlocked ? [coatPicker(row, actions), seal(row)] : []),
  );
  line.setAttribute('aria-disabled', String(!unlocked));
  if (unlocked) line.dataset.tierOf = character.id;
  if (last) line.dataset.autofocus = 'true';
  return line;
}

export function selectScreen(data: ScreenData, actions: UiActions): HTMLElement {
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '캐릭터 선택'),
    h('p', { class: 'dim' }, '위아래로 캐릭터, 좌우로 덧칠 단계를 고르고 Enter로 시작합니다.'),
    h(
      'div',
      { class: 'lines characters' },
      ...data.characters.map((row) => characterLine(row, actions)),
    ),
    button('뒤로 (ESC)', () => actions.back()),
  );
}
