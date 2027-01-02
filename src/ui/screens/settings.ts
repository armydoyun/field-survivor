/** 설정 화면. */
import { INKS } from '../../data/inks.ts';
import { button, h } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import { onPick, optionRow, spoken } from '../options.ts';
import type { Option } from '../options.ts';
import type { ScreenData, SettingKey, UiActions } from '../view.ts';
import { unsaved } from './notes.ts';

const SETTING_NAMES: readonly [SettingKey, string][] = [
  ['sound', '소리'],
  ['volume', '음량'],
  ['shake', '화면 흔들림'],
  ['damageNumbers', '피해 숫자'],
  ['reducedEffects', '이펙트 줄이기'],
  ['ink', '선 색'],
  ['notes', '안내 쪽지'],
];

const VOLUME_BARS = 10;
const named = (...names: string[]): Option[] => names.map((name) => ({ face: name, name }));

/** 점점 높아지는 막대. 누른 막대까지 찬다. */
function volumeBars(volume: number, pick: (index: number) => void): HTMLElement {
  const filled = Math.round(volume * VOLUME_BARS);
  const bars = Array.from({ length: VOLUME_BARS }, (_, index) => {
    const bar = h('i');
    bar.style.height = `${(100 * (index + 3)) / (VOLUME_BARS + 2)}%`;
    const slot = h('span', { class: index < filled ? 'bar on' : 'bar' }, bar);
    return onPick(slot, () => pick(index + 1));
  });
  const percent = `${Math.round(volume * 100)}%`;
  return spoken(h('span', { class: 'bars' }, ...bars, h('small', {}, percent)), percent);
}

function inkOptions(stamps: number): Option[] {
  return INKS.map(({ name, color, stamps: needed }) => {
    const dot = h('i', { class: 'ink-dot' });
    const locked = needed > stamps;
    if (!locked) dot.style.setProperty('--dot', color);
    return { face: dot, name: locked ? `${name} (잠김)` : name, locked };
  });
}

/** 한 칸의 선택지. 차례는 app의 adjust-setting.ts와 같다. */
function choices({ settings, stamps }: ScreenData, key: SettingKey, actions: UiActions) {
  const pick = (index: number) => actions.setSetting(key, index);
  if (key === 'volume') return volumeBars(settings.volume, pick);
  if (key === 'ink') {
    const chosen = INKS.findIndex((ink) => ink.id === settings.ink);
    return optionRow(inkOptions(stamps.length), chosen, pick);
  }
  if (key === 'damageNumbers') {
    const chosen = settings.damageNumbers ? (settings.allNumbers ? 2 : 1) : 0;
    return optionRow(named('끔', '큰 적만', '전부'), chosen, pick);
  }
  return optionRow(named('끔', '켬'), settings[key] ? 1 : 0, pick);
}

/** 다음 선 색이 풀리는 조건. 다 풀렸으면 빈 목록 */
function nextInk(stamps: number): HTMLElement[] {
  const next = INKS.find((ink) => ink.stamps > stamps);
  if (!next) return [];
  const text = `도장 ${next.stamps}개를 모으면 ${next.name} 선이 풀립니다. (지금 ${stamps}개)`;
  return [h('p', { class: 'dim small' }, text)];
}

export function settingsScreen(data: ScreenData, actions: UiActions): HTMLElement {
  const rows = SETTING_NAMES.map(([key, name], index) => {
    const entry = h(
      'button',
      { class: 'line setting', onClick: () => actions.adjust(key, 0) },
      h('strong', {}, key === 'sound' ? withKey(name, 'M', data.touch) : name),
      choices(data, key, actions),
    );
    entry.dataset.adjust = key;
    if (index === 0) entry.dataset.autofocus = 'true';
    return entry;
  });
  const again = h(
    'button',
    { class: 'line setting', onClick: () => actions.resetNotes() },
    h('strong', {}, '처음부터 다시 보기'),
    h('span', { class: 'dim small' }, data.fresh ? '처음부터 보입니다' : '본 쪽지를 잊습니다'),
  );
  const help = data.touch ? '눌러서 바꿉니다.' : '위아래로 고르고 좌우 또는 Enter로 바꿉니다.';
  return h(
    'section',
    { class: data.state ? 'screen veil' : 'screen solid' },
    h('h2', {}, '설정'),
    h('div', { class: 'lines narrow settings' }, ...rows, again),
    ...nextInk(data.stamps.length),
    h('p', { class: 'dim small' }, help),
    button(withKey('뒤로', 'ESC', data.touch), () => actions.back()),
    ...unsaved(data).map((text) => h('p', { class: 'small warn' }, text)),
  );
}
