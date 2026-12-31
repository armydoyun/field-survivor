/** 영구 강화 화면. */
import type { ModifierId } from '../../data/schema.ts';
import { MODIFIER_LABELS } from '../../data/stat-labels.ts';
import { formatBonus } from '../cards.ts';
import { button, h } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { ScreenData, UiActions, UpgradeRow } from '../view.ts';
import { unsaved } from './notes.ts';

/** "이동 +3% → +6%" */
function effect({ item, level, price }: UpgradeRow): string {
  return (Object.keys(item.perLevel) as ModifierId[])
    .map((key) => {
      const { name, unit } = MODIFIER_LABELS[key];
      const at = (times: number) => formatBonus((item.perLevel[key] ?? 0) * times, unit);
      return price === null ? `${name} ${at(level)}` : `${name} ${at(level)} → ${at(level + 1)}`;
    })
    .join(' · ');
}

export function upgradeScreen(data: ScreenData, actions: UiActions): HTMLElement {
  const rows = data.upgrades.map((row, index) => {
    const { item, level, price } = row;
    const affordable = price !== null && data.gold >= price;
    const entry = h(
      'button',
      {
        class: affordable ? 'line' : 'line off',
        onClick: () => actions.buy(item.id),
      },
      h('strong', {}, item.name),
      h('span', { class: 'pips' }, '●'.repeat(level) + '○'.repeat(item.maxLevel - level)),
      h('span', { class: 'effect' }, effect(row)),
      h('span', { class: 'price' }, price === null ? '끝까지 올림' : `${price} 골드`),
    );
    entry.setAttribute('aria-disabled', String(!affordable));
    if (index === 0) entry.dataset.autofocus = 'true';
    return entry;
  });
  const help = data.touch ? '눌러서 삽니다.' : '위아래로 고르고 Enter로 삽니다.';
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '영구 강화'),
    h('p', { class: 'gold' }, `가진 골드 ${data.gold}`),
    h('div', { class: 'lines' }, ...rows),
    h('p', { class: 'dim small' }, `${help} 다음 판부터 적용됩니다.`),
    button(withKey('뒤로', 'ESC', data.touch), () => actions.back()),
    ...unsaved(data).map((text) => h('p', { class: 'small warn' }, text)),
  );
}
