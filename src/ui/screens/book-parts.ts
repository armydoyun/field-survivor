/** 도감의 갈피가 함께 쓰는 조각: 항목, 목록의 한 줄, 펼친 장의 머리와 표. */
import { h } from '../dom.ts';

export interface BookItem {
  card: HTMLButtonElement;
  /** 펼친 장의 내용 */
  page(): HTMLElement[];
}

export function listRow(
  picture: HTMLElement | null,
  name: string,
  onClick: () => void,
): HTMLButtonElement {
  const art = h('i', { class: 'book-thumb' }, ...(picture ? [picture] : []));
  return h('button', { class: 'book-row', onClick }, art, h('span', {}, name));
}

/** 그림 · 이름 · 한 줄 설명. aside는 이름 줄 오른쪽 끝의 덧말 */
export function head(
  picture: HTMLElement | null,
  name: string,
  lines: readonly string[],
  aside = '',
): HTMLElement {
  const side = aside ? [h('p', { class: 'book-aside dim small' }, aside)] : [];
  const words = h(
    'div',
    { class: 'book-words' },
    h('div', { class: 'book-title' }, h('h3', {}, name), ...side),
    ...lines.filter(Boolean).map((line) => h('p', {}, line)),
  );
  return h('div', { class: 'book-head' }, ...(picture ? [picture] : []), words);
}

export function facts(rows: readonly (readonly [string, string])[]): HTMLElement {
  return h('dl', {}, ...rows.flatMap(([name, text]) => [h('dt', {}, name), h('dd', {}, text)]));
}

/** 둘 중 하나로 고르는 마지막 갈래 */
export function branch(picture: HTMLElement, name: string, lines: readonly string[]): HTMLElement {
  const text = lines.filter(Boolean).map((line) => h('p', { class: 'small' }, line));
  return h('div', { class: 'book-branch' }, picture, h('strong', {}, name), ...text);
}
