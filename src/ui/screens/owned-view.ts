/** 일시정지 화면의 '가진 것' 목록과 고른 것의 설명. 고를 때는 설명만 갈아 끼운다. */
import type { GameState } from '../../sim/types.ts';
import { h } from '../dom.ts';
import { ownedInfo } from '../owned-info.ts';
import type { Info } from '../owned-info.ts';
import type { MakeIcon, UiActions } from '../view.ts';

const ICON_SIZE = 26;

/** 화면을 다시 만들어도 남는 '고른 것'. 값은 ui/index.ts가 들고 있다. */
export interface Picks {
  chosen: string | null;
}

function detail({ title, text, now, next, more, foot }: Info): HTMLElement[] {
  const rows: [string, string][] = [
    ['name', title],
    ['text', text],
    ['now', now],
    ['next', next],
    ...more.map((line): [string, string] => ['more', line]),
    ['foot', foot],
  ];
  return rows
    .filter(([, line]) => line !== '')
    .map(([kind, line]) => h('p', { class: kind }, line));
}

export function ownedView(
  state: Readonly<GameState>,
  picks: Picks,
  actions: UiActions,
  makeIcon: MakeIcon,
): HTMLElement {
  const items = ownedInfo(state);
  const body = h('div', { class: 'detail-body' });
  const buttons = items.map((info) => {
    const element = h(
      'button',
      {
        class: 'pick',
        onClick: () => {
          select(info);
          actions.inspect();
        },
      },
      info.icon ? makeIcon(info.icon, ICON_SIZE) : h('span', { class: 'no-icon' }),
      h('span', {}, info.name),
    );
    // 키보드로 옮기면 설명이 따라간다.
    element.addEventListener('focus', () => select(info));
    return element;
  });

  function select(info: Info): void {
    picks.chosen = info.key;
    buttons.forEach((element, index) => {
      if (items[index] === info) element.setAttribute('aria-current', 'true');
      else element.removeAttribute('aria-current');
    });
    body.replaceChildren(...detail(info));
  }

  select(items.find(({ key }) => key === picks.chosen) ?? items[0]);
  return h(
    'div',
    { class: 'build' },
    h('div', { class: 'panel picks' }, ...buttons),
    h('div', { class: 'panel detail' }, body),
  );
}
