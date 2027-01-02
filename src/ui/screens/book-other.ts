/** 도감의 '그 밖' 갈피: 올가미 · 큰 고리 · 상태 표시 · 문구 아이템 · 지면 사건 · 조작키. */
import { BIG_LOOP_TEXT, EVENT_TEXT, ITEM_SOURCE, ITEM_TEXT } from '../../data/book/guide.ts';
import { KEY_TEXT, STATUS_TEXT } from '../../data/book/guide.ts';
import type { EventId } from '../../data/book/guide.ts';
import { ITEMS } from '../../data/items.ts';
import { PUBLIC_STAGES } from '../../data/stages/index.ts';
import { FOE_STATUSES, MY_STATUSES } from '../../data/statuses.ts';
import type { FoeStatusId, MyStatusId } from '../../data/schema.ts';
import { h } from '../dom.ts';
import type { Art } from '../view.ts';
import { loopItem } from './book-gear.ts';
import { facts, head, listRow } from './book-parts.ts';
import type { BookItem } from './book-parts.ts';

const MARK = 64;

function pictured(picture: HTMLElement, name: string, text: string): HTMLElement {
  const words = h('div', {}, h('strong', {}, name), h('p', {}, text));
  return h('div', { class: 'book-mark' }, picture, words);
}

function statusPage(art: Art): HTMLElement[] {
  const ids = [...Object.keys(FOE_STATUSES), ...Object.keys(MY_STATUSES)] as (
    FoeStatusId | MyStatusId
  )[];
  const marks = ids.map((id) => {
    const [name, text] = STATUS_TEXT[id];
    return pictured(art.mark(id, MARK), name, text);
  });
  return [head(null, '상태 표시', []), ...marks];
}

function itemPage(art: Art): HTMLElement[] {
  const marks = ITEMS.map(({ id, name }) => pictured(art.mark(id, MARK), name, ITEM_TEXT[id]));
  return [head(null, '문구 아이템', [ITEM_SOURCE]), ...marks];
}

/** 그 사건이 나오는 지면들 */
function places(event: EventId): string {
  const names = PUBLIC_STAGES.filter(({ events }) => events.some(({ type }) => type === event));
  return names.map(({ name }) => name).join(' · ');
}

function eventPage(): HTMLElement[] {
  const rows = (Object.keys(EVENT_TEXT) as EventId[])
    .filter((id) => places(id) !== '')
    .map((id): [string, string] => {
      const [name, text] = EVENT_TEXT[id];
      return [name, `${places(id)}. ${text}`];
    });
  return [head(null, '지면 사건', []), facts(rows)];
}

export function otherItems(art: Art, touch: boolean, open: (index: number) => void): BookItem[] {
  const pages: [string, () => HTMLElement[]][] = [
    ['큰 고리', () => [head(null, '큰 고리의 보상', []), facts(BIG_LOOP_TEXT)]],
    ['상태 표시', () => statusPage(art)],
    ['문구 아이템', () => itemPage(art)],
    ['지면 사건', eventPage],
    ['조작키', () => [head(null, '조작', []), facts(touch ? KEY_TEXT.touch : KEY_TEXT.keyboard)]],
  ];
  const rest = pages.map(([name, page], index) => ({
    card: listRow(null, name, () => open(index + 1)),
    page,
  }));
  return [loopItem(art, () => open(0)), ...rest];
}
