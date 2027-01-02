/** 도감의 적 · 보스 갈피: 격자의 카드와 펼친 한 장. 안 만난 것은 회색 그림자와 ???. */
import { BOSS_TEXT } from '../../data/book/bosses.ts';
import { FOE_TEXT } from '../../data/book/foes.ts';
import type { BossId, EnemyId } from '../../data/schema.ts';
import { clock, h } from '../dom.ts';
import type { Art, BookEntry, BookTab } from '../view.ts';
import type { BookItem } from './book-parts.ts';

const CARD_ART = 60;
const PAGE_ART = 130;
const UNKNOWN = '???';

function foeCard({ id, name, met }: BookEntry, art: Art, onClick: () => void): HTMLButtonElement {
  return h(
    'button',
    { class: met ? 'book-card' : 'book-card unmet', onClick },
    art.foe(id, CARD_ART),
    h('span', {}, met ? name : UNKNOWN),
  );
}

/** "모눈에서 처음부터 · 오선지에서 1:00부터". 보스는 나오는 시각이다. */
function places({ where }: BookEntry, tab: BookTab): string {
  return where
    .map(({ stage, from }) => {
      if (from === 0) return `${stage}에서 처음부터`;
      return `${stage}에서 ${clock(from)}${tab === 'foe' ? '부터' : ''}`;
    })
    .join(' · ');
}

function rows(entry: BookEntry, tab: BookTab): [string, string][] {
  if (tab === 'foe') {
    const { does, lasso, weapon } = FOE_TEXT[entry.id as EnemyId];
    return [
      ['하는 일', does],
      ['올가미로', lasso],
      ['무기로', weapon],
    ];
  }
  const { does, wrap } = BOSS_TEXT[entry.id as BossId];
  return [
    ['패턴', does],
    ['감싸기', `${wrap.name}. ${wrap.how}`],
  ];
}

function foePage(entry: BookEntry, tab: BookTab, art: Art): HTMLElement[] {
  const picture = h(
    'div',
    { class: entry.met ? 'book-art' : 'book-art unmet' },
    art.foe(entry.id, PAGE_ART),
  );
  if (!entry.met) {
    return [picture, h('h3', {}, UNKNOWN), h('p', { class: 'dim' }, '아직 만나지 못했습니다.')];
  }
  const facts = rows(entry, tab).flatMap(([name, text]) => [h('dt', {}, name), h('dd', {}, text)]);
  return [
    picture,
    h('h3', {}, entry.name),
    h('p', { class: 'dim small' }, places(entry, tab)),
    h('dl', {}, ...facts),
    h('p', { class: 'dim small' }, `지금까지 지운 수 ${entry.count}`),
  ];
}

export function foeItems(
  entries: readonly BookEntry[],
  tab: BookTab,
  art: Art,
  open: (index: number) => void,
): BookItem[] {
  return entries.map((entry, index) => ({
    card: foeCard(entry, art, () => open(index)),
    page: () => foePage(entry, tab, art),
  }));
}
