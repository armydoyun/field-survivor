/** 고른 캐릭터의 패널: 큰 초상 · 이름 · 시작 무기 · 설명(잠겼으면 전체 조건) · 덧칠 · 시작. */
import { bossData } from '../../data/bosses.ts';
import { stampData } from '../../data/stamps.ts';
import { weaponData } from '../../data/weapons.ts';
import type { CharacterData } from '../../data/schema.ts';
import { h } from '../dom.ts';
import type { Art, CharacterRow, UiActions } from '../view.ts';
import { coatPicker } from './coat-picker.ts';
import { coatText } from './notes.ts';

type Unlock = NonNullable<CharacterData['unlock']>;

/** 초상의 크기(논리 px): 마우스 · 손가락 */
const PORTRAIT = { mouse: 124, touch: 150 };

function about({ data, unlocked }: CharacterRow): string {
  const { unlock } = data;
  if (unlocked || !unlock) return data.text;
  return unlockText(unlock);
}

/** 잠긴 캐릭터를 여는 법 */
export function unlockText(unlock: Unlock): string {
  if ('boss' in unlock) return `「${bossData(unlock.boss).name}」을(를) 처치하면 풀립니다.`;
  const { name, text } = stampData(unlock.stamp);
  return `도장 「${name}」(${text})을(를) 찍으면 풀립니다.`;
}

/** 잠긴 캐릭터도 눌리기는 한다. 시작하지 않고 막힌 소리가 난다. */
function startButton({ data, unlocked }: CharacterRow, actions: UiActions): HTMLButtonElement {
  const start = h('button', { class: 'primary', onClick: () => actions.start(data.id) }, '시작');
  start.setAttribute('aria-disabled', String(!unlocked));
  return start;
}

export function characterPanel(
  row: CharacterRow,
  actions: UiActions,
  portrait: Art['portrait'],
  touch: boolean,
): HTMLElement {
  const { data, unlocked, tier } = row;
  const picture = portrait(data.id, touch ? PORTRAIT.touch : PORTRAIT.mouse);
  const words = h(
    'div',
    { class: 'words' },
    h(
      'p',
      { class: 'who' },
      h('strong', {}, data.name),
      h('span', {}, `시작 무기: ${weaponData(data.weapon).name}`),
    ),
    h('p', {}, about(row)),
    ...(unlocked ? [coatPicker(row, actions)] : []),
    ...(unlocked && tier > 0 ? [h('p', { class: 'rules' }, coatText(tier))] : []),
  );
  const panel = h(
    'div',
    { class: unlocked ? 'character-panel' : 'character-panel locked' },
    picture,
    words,
    startButton(row, actions),
  );
  return panel;
}
