/** 도장첩: 도장 12개와, 도장으로 풀리는 선 색. */
import { INKS } from '../../data/inks.ts';
import { STAMPS, STAMP_GOLD } from '../../data/stamps.ts';
import { h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { ScreenData, UiActions } from '../view.ts';

function stampCard({ name, text }: (typeof STAMPS)[number], stamped: boolean): HTMLElement {
  return h(
    'article',
    { class: stamped ? 'stamp-card stamped' : 'stamp-card' },
    h('span', { class: 'mark' }, stamped ? name : '?'),
    h('strong', {}, name),
    h('span', { class: 'small dim' }, text),
    h('span', { class: 'small reward' }, stamped ? '찍음' : `골드 +${STAMP_GOLD}`),
  );
}

/** "● 보라 도장 4개" 줄. 풀린 것은 진하게 */
function inkLine(count: number): HTMLElement {
  const items = INKS.filter((ink) => ink.stamps > 0).map((ink) => {
    const dot = h('i');
    dot.style.setProperty('--dot', ink.color);
    const open = count >= ink.stamps;
    const label = open
      ? `${ink.name} 선 (설정에서 고르기)`
      : `${ink.name} 선: 도장 ${ink.stamps}개`;
    return h('span', { class: open ? 'ink-goal open' : 'ink-goal' }, dot, label);
  });
  return h('p', { class: 'small ink-goals' }, ...items);
}

export function stampsScreen(data: ScreenData, actions: UiActions): HTMLElement {
  const stamped = new Set(data.stamps);
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, `도장첩 ${stamped.size} / ${STAMPS.length}`),
    inkLine(stamped.size),
    h('div', { class: 'stamps' }, ...STAMPS.map((item) => stampCard(item, stamped.has(item.id)))),
    primary(withKey('뒤로', 'ESC', data.touch), () => actions.back()),
  );
}
