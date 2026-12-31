/** 설정 화면. */
import { INKS } from '../../data/inks.ts';
import type { Settings } from '../../data/settings.ts';
import { button, h } from '../dom.ts';
import type { ScreenData, SettingKey, UiActions } from '../view.ts';
import { unsaved } from './notes.ts';

const SETTING_NAMES: readonly [SettingKey, string][] = [
  ['sound', '소리 (M)'],
  ['volume', '음량'],
  ['shake', '화면 흔들림'],
  ['damageNumbers', '피해 숫자'],
  ['reducedEffects', '이펙트 줄이기'],
  ['ink', '선 색'],
];

function shown(settings: Readonly<Settings>, key: SettingKey): (Node | string)[] {
  if (key === 'ink') {
    const ink = INKS.find((item) => item.id === settings.ink) ?? INKS[0];
    const dot = h('i', { class: 'ink-dot' });
    dot.style.background = ink.color;
    return ['◀ ', dot, `${ink.name} ▶`];
  }
  if (key === 'damageNumbers') {
    const big = settings.damageNumbers && !settings.allNumbers;
    return [`◀ ${big ? '큰 적만' : settings.damageNumbers ? '전부' : '끔'} ▶`];
  }
  const value = settings[key];
  const text = typeof value === 'number' ? `${Math.round(value * 100)}%` : value ? '켬' : '끔';
  return [`◀ ${text} ▶`];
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
      h('strong', {}, name),
      h('span', { class: 'value' }, ...shown(data.settings, key)),
    );
    entry.dataset.adjust = key;
    if (index === 0) entry.dataset.autofocus = 'true';
    return entry;
  });
  return h(
    'section',
    { class: data.state ? 'screen veil' : 'screen solid' },
    h('h2', {}, '설정'),
    h('div', { class: 'lines narrow' }, ...rows),
    ...nextInk(data.stamps.length),
    h('p', { class: 'dim small' }, '위아래로 고르고 좌우 또는 Enter로 바꿉니다.'),
    button('뒤로 (ESC)', () => actions.back()),
    ...unsaved(data).map((text) => h('p', { class: 'small warn' }, text)),
  );
}
