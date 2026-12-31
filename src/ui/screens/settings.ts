/** 설정 화면. */
import { button, h } from '../dom.ts';
import type { ScreenData, SettingKey, UiActions } from '../view.ts';
import { unsaved } from './notes.ts';

const SETTING_NAMES: readonly [SettingKey, string][] = [
  ['sound', '소리 (M)'],
  ['volume', '음량'],
  ['shake', '화면 흔들림'],
  ['damageNumbers', '피해 숫자'],
  ['reducedEffects', '이펙트 줄이기'],
];

export function settingsScreen(data: ScreenData, actions: UiActions): HTMLElement {
  const rows = SETTING_NAMES.map(([key, name], index) => {
    const value = data.settings[key];
    const shown = typeof value === 'number' ? `${Math.round(value * 100)}%` : value ? '켬' : '끔';
    const entry = h(
      'button',
      { class: 'line setting', onClick: () => actions.adjust(key, 0) },
      h('strong', {}, name),
      h('span', { class: 'value' }, `◀ ${shown} ▶`),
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
    h('p', { class: 'dim small' }, '위아래로 고르고 좌우 또는 Enter로 바꿉니다.'),
    button('뒤로 (ESC)', () => actions.back()),
    ...unsaved(data).map((text) => h('p', { class: 'small warn' }, text)),
  );
}
