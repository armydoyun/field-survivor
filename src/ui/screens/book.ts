/** 도감 화면의 틀: 갈피, 왼쪽의 항목, 오른쪽에 펼친 한 장. 갈피의 내용은 book-*.ts에 있다. */
import { CHARACTERS } from '../../data/characters.ts';
import { PASSIVES } from '../../data/passives.ts';
import { WEAPONS } from '../../data/weapons.ts';
import { button, h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { Art, BookTab, BookView, ScreenData, UiActions } from '../view.ts';
import { foeItems } from './book-foes.ts';
import { passiveItems, weaponItems } from './book-gear.ts';
import { otherItems } from './book-other.ts';
import type { BookItem } from './book-parts.ts';
import { characterItems } from './book-people.ts';

/** 적 · 보스의 카드 격자의 열 수. 나머지 갈피는 한 줄씩이다. */
const COLUMNS = 4;

function labels({ pages }: BookView): Record<BookTab, string> {
  return {
    foe: `적 ${pages.foe.length}`,
    boss: `보스 ${pages.boss.length}`,
    weapon: `무기 ${WEAPONS.length}`,
    passive: `도구 ${PASSIVES.length}`,
    character: `캐릭터 ${CHARACTERS.length}`,
    other: '그 밖',
  };
}

function itemsOf(
  book: BookView,
  art: Art,
  touch: boolean,
  open: (index: number) => void,
): BookItem[] {
  const { tab, pages } = book;
  if (tab === 'foe' || tab === 'boss') return foeItems(pages[tab], tab, art, open);
  if (tab === 'weapon') return weaponItems(art, open);
  if (tab === 'passive') return passiveItems(art, open);
  if (tab === 'character') return characterItems(art, open);
  return otherItems(art, touch, open);
}

export function bookScreen(data: ScreenData, actions: UiActions, art: Art): HTMLElement {
  const book = data.book!;
  const grid = book.tab === 'foe' || book.tab === 'boss';
  let open = -1;
  const items = itemsOf(book, art, data.touch, turnTo);
  // 장을 모두 만들어 둔다. 화면을 띄울 때 한 번에 펜 테가 입혀지고, 넘길 때는 보이기만 바꾼다.
  const leaves = items.map(({ page }) => h('div', { class: 'book-leaf' }, ...page()));
  leaves.forEach((leaf) => (leaf.hidden = true));
  const body = h('div', { class: 'book-body' }, ...leaves);

  function turnTo(index: number): void {
    if (index === open) return;
    const first = open < 0;
    leaves.forEach((leaf, at) => (leaf.hidden = at !== index));
    open = index;
    body.scrollTop = 0;
    items.forEach(({ card }, at) => card.setAttribute('aria-current', String(at === index)));
    if (!first) actions.leafBook();
  }

  items.forEach(({ card }, index) => card.addEventListener('focus', () => turnTo(index)));
  // 적 · 보스는 만난 것부터 펼친다.
  const met = grid ? book.pages[book.tab as 'foe' | 'boss'].findIndex((entry) => entry.met) : 0;
  const start = Math.max(0, met);
  turnTo(start);
  items[start].card.dataset.autofocus = 'true';

  const tabs = Object.entries(labels(book)).map(([id, label]) => {
    const make = id === book.tab ? primary : button;
    const item = make(label, () => actions.bookTab(id as BookTab));
    item.setAttribute('aria-pressed', String(id === book.tab));
    return item;
  });
  const list = h('div', { class: 'book-scroll' }, ...items.map(({ card }) => card));
  list.dataset.grid = String(grid ? COLUMNS : 1);
  const row = h('div', { class: 'row' }, ...tabs);
  row.dataset.row = 'tabs';
  return h(
    'section',
    { class: grid ? 'screen solid book cards-view' : 'screen solid book list-view' },
    h('h2', {}, '도감'),
    row,
    h(
      'div',
      { class: 'book-spread' },
      h('div', { class: 'book-grid' }, list),
      h('div', { class: 'book-page' }, body),
    ),
    button(withKey('뒤로', 'ESC', data.touch), () => actions.back()),
  );
}
