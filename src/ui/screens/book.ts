/** 도감 화면의 틀: 갈피, 항목의 격자, 펼친 한 장. 갈피의 내용은 book-foes.ts에 있다. */
import { h, primary, button } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { Art, BookEntry, BookTab, ScreenData, UiActions } from '../view.ts';
import { foeCard, foePage } from './book-foes.ts';

const TABS: Record<BookTab, string> = { foe: '적', boss: '보스' };
const COLUMNS = 4;

export function bookScreen(data: ScreenData, actions: UiActions, art: Art): HTMLElement {
  const { tab, pages } = data.book!;
  const entries = pages[tab];
  const body = h('div', { class: 'book-body' });
  const cards: HTMLButtonElement[] = [];
  let open: BookEntry | null = null;

  function turnTo(entry: BookEntry): void {
    if (entry === open) return;
    const first = open === null;
    open = entry;
    body.replaceChildren(...foePage(entry, tab, art));
    cards.forEach((card, index) =>
      card.setAttribute('aria-current', String(entries[index] === entry)),
    );
    if (!first) actions.leafBook();
  }

  for (const entry of entries) {
    const card = foeCard(entry, art, () => turnTo(entry));
    card.addEventListener('focus', () => turnTo(entry));
    cards.push(card);
  }
  const start = Math.max(
    0,
    entries.findIndex((entry) => entry.met),
  );
  turnTo(entries[start]);
  cards[start].dataset.autofocus = 'true';

  const tabs = (Object.keys(TABS) as BookTab[]).map((id) => {
    const make = id === tab ? primary : button;
    const item = make(`${TABS[id]} ${pages[id].length}`, () => actions.bookTab(id));
    item.setAttribute('aria-pressed', String(id === tab));
    return item;
  });
  const grid = h('div', { class: 'book-grid' }, ...cards);
  grid.dataset.grid = String(COLUMNS);
  const row = h('div', { class: 'row' }, ...tabs);
  row.dataset.row = 'tabs';
  return h(
    'section',
    { class: 'screen solid book' },
    h('h2', {}, '도감'),
    row,
    h('div', { class: 'book-spread' }, grid, h('div', { class: 'book-page' }, body)),
    button(withKey('뒤로', 'ESC', data.touch), () => actions.back()),
  );
}
