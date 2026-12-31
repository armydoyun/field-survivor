/** 하던 판을 접을지 묻는 화면. */
import { button, h, primary } from '../dom.ts';
import type { ScreenData, UiActions } from '../view.ts';
import { runLabel } from './notes.ts';

/** 저장된 판을 버리는 일은 한 번 확인한다. 초점은 잃을 것이 없는 쪽에 둔다. */
export function discardScreen({ saved }: ScreenData, actions: UiActions): HTMLElement {
  const [label, gold] = saved ? [runLabel(saved), saved.gold] : ['', 0];
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '새로 시작할까요?'),
    h('p', {}, `하던 판(${label})은 여기서 끝나고 골드 ${gold}을(를) 받습니다.`),
    h(
      'div',
      { class: 'row' },
      primary('하던 판 이어하기', () => actions.continueRun()),
      button('접고 새로 시작', () => actions.discardRun()),
      button('뒤로 (ESC)', () => actions.back()),
    ),
  );
}
