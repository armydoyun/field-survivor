/** 이름과 값을 줄지어 보이는 표. 일시정지 · 결과가 쓴다. */
import { h } from '../dom.ts';

export function facts(rows: readonly (readonly [string, string])[]): HTMLElement {
  return h(
    'dl',
    { class: 'facts' },
    ...rows.flatMap(([name, value]) => [h('dt', {}, name), h('dd', {}, value)]),
  );
}
