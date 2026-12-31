/** 제목 화면. */
import { button, clock, h, primary } from '../dom.ts';
import type { ScreenData, UiActions } from '../view.ts';
import { runLabel, unsaved } from './notes.ts';

function record({ records }: ScreenData): string {
  if (records.time === 0) return '아직 기록이 없습니다.';
  const wins = records.wins > 0 ? ` · 승리 ${records.wins}번` : '';
  return `최고 기록 ${clock(records.time)} · 처치 ${records.kills} · 올가미 한 번에 ${records.loopBest}${wins}`;
}

function startButtons({ saved }: ScreenData, actions: UiActions): HTMLElement[] {
  if (!saved) return [primary('시작 (Enter)', () => actions.openSelect())];
  return [
    primary(`이어하기 (${runLabel(saved)})`, () => actions.continueRun()),
    button('새로 시작', () => actions.openSelect()),
  ];
}

export function titleScreen(data: ScreenData, actions: UiActions): HTMLElement {
  return h(
    'section',
    { class: 'screen solid title' },
    h('h1', {}, '여백'),
    h('p', { class: 'lead' }, '종이 위의 낙서들이 살아났다.'),
    h('div', { class: 'demo' }, h('i', { class: 'demo-loop' }), h('i', { class: 'demo-dot' })),
    h(
      'p',
      {},
      '움직이면 파란 선이 남습니다. ',
      h('strong', {}, '선으로 고리를 만들면 안에 갇힌 것이 지워집니다.'),
    ),
    h('p', { class: 'dim' }, '무기는 저절로 나갑니다. WASD 또는 방향키로 움직이기만 하세요.'),
    ...(data.notice ? [h('p', { class: 'small warn' }, data.notice)] : []),
    h(
      'div',
      { class: 'row' },
      ...startButtons(data, actions),
      button('영구 강화', () => actions.openUpgrade()),
      button('설정', () => actions.openSettings()),
    ),
    h('p', { class: 'record' }, record(data)),
    h('p', { class: 'dim small' }, 'ESC 일시정지 · F9 즉시 숨기기 · M 소리'),
    ...unsaved(data).map((text) => h('p', { class: 'small warn' }, text)),
  );
}
