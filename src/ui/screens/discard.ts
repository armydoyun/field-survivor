/** 하던 판을 접을지 묻는 화면. */
import { button, clock, h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { SavedView, ScreenData, UiActions } from '../view.ts';
import { facts } from './facts.ts';

function savedRows({ time, stage, character, level, tier, gold }: SavedView): [string, string][] {
  const coat: [string, string][] = tier > 0 ? [['덧칠', `${tier}단계`]] : [];
  return [
    ['버틴 시간', clock(time)],
    ['지면', stage],
    ['캐릭터', character],
    ['레벨', String(level)],
    ...coat,
    ['접으면 받는 골드', `+${gold}`],
  ];
}

/** 저장된 판을 버리는 일은 한 번 확인한다. 초점은 잃을 것이 없는 쪽에 둔다. */
export function discardScreen({ saved, touch }: ScreenData, actions: UiActions): HTMLElement {
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '새로 시작할까요?'),
    h('p', {}, '하던 판은 여기서 끝납니다. 포기한 것과 같이 골드와 기록을 받습니다.'),
    ...(saved ? [facts(savedRows(saved))] : []),
    h(
      'div',
      { class: 'row' },
      primary('하던 판 이어하기', () => actions.continueRun()),
      button('접고 새로 시작', () => actions.discardRun()),
      button(withKey('뒤로', 'ESC', touch), () => actions.back()),
    ),
  );
}
