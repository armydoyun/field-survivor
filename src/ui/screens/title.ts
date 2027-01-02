/** 제목 화면. */
import { STAMPS } from '../../data/stamps.ts';
import { button, clock, h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { Art, ScreenData, UiActions } from '../view.ts';
import { runLabel, unsaved } from './notes.ts';

/** 지면마다 이긴 가장 높은 덧칠: "모눈 덧칠 3 · 오선지 승리". 덧칠 없이 이긴 1지면은 승리 횟수가 말한다. */
function cleared({ stages }: ScreenData): string[] {
  const won = stages.filter(({ data, cleared: coat }) => coat || (data.needs && coat === 0));
  return won.map(({ data, cleared: coat }) => `${data.name} ${coat ? `덧칠 ${coat}` : '승리'}`);
}

function record(data: ScreenData): string {
  const { records } = data;
  if (records.time === 0) return '아직 기록이 없습니다.';
  const wins = records.wins > 0 ? [`승리 ${records.wins}번`] : [];
  const best = `최고 기록 ${clock(records.time)} · 처치 ${records.kills}`;
  return [best, `올가미 한 번에 ${records.loopBest}`, ...wins, ...cleared(data)].join(' · ');
}

/** 하던 판이 있으면 이어하기를 한 줄 크게, 나머지는 그 아래에 둔다. */
function menu(data: ScreenData, actions: UiActions): HTMLElement[] {
  const { saved, stamps } = data;
  const others = [
    button('연습장', () => actions.openPractice()),
    button('도감', () => actions.openBook()),
    button('영구 강화', () => actions.openUpgrade()),
    button(`도장첩 ${stamps.length}/${STAMPS.length}`, () => actions.openStamps()),
    button('설정', () => actions.openSettings()),
  ];
  if (!saved) {
    const start = primary(withKey('시작', 'Enter', data.touch), () => actions.begin());
    return [h('div', { class: 'row' }, start, ...others)];
  }
  const resume = primary(`이어하기 (${runLabel(saved)})`, () => actions.continueRun());
  resume.classList.add('resume');
  const restart = button('새로 시작', () => actions.openSelect());
  return [resume, h('div', { class: 'row' }, restart, ...others)];
}

export function titleScreen(data: ScreenData, actions: UiActions, art: Art): HTMLElement {
  return h(
    'section',
    { class: 'screen solid title' },
    h('h1', {}, '여백'),
    art.title(data.settings),
    h('p', { class: 'lead' }, '선으로 감싸면 지워집니다'),
    ...(data.notice ? [h('p', { class: 'small warn' }, data.notice)] : []),
    ...menu(data, actions),
    h('p', { class: 'record' }, record(data)),
    ...unsaved(data).map((text) => h('p', { class: 'small warn' }, text)),
  );
}
