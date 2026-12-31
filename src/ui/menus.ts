/** 판 밖의 화면: 제목, 캐릭터 선택, 영구 강화, 설정. */
import { bossData } from '../data/bosses.ts';
import { MODIFIER_LABELS } from '../data/labels.ts';
import type { ModifierId } from '../data/schema.ts';
import { weaponData } from '../data/weapons.ts';
import { formatBonus } from './cards.ts';
import { button, clock, h, primary } from './dom.ts';
import type { SavedView, ScreenData, SettingKey, UiActions, UpgradeRow } from './view.ts';

function record({ records }: ScreenData): string {
  if (records.time === 0) return '아직 기록이 없습니다.';
  const wins = records.wins > 0 ? ` · 승리 ${records.wins}번` : '';
  return `최고 기록 ${clock(records.time)} · 처치 ${records.kills} · 올가미 한 번에 ${records.loopBest}${wins}`;
}

function unsaved({ persistent }: ScreenData): string[] {
  return persistent ? [] : ['저장할 수 없는 환경입니다. 창을 닫으면 기록이 사라집니다.'];
}

/** "12:34 · 서기 · Lv 23" */
function runLabel({ time, character, level, tier }: SavedView): string {
  const coat = tier > 0 ? ` · 덧칠 ${tier}` : '';
  return `${clock(time)} · ${character} · Lv ${level}${coat}`;
}

function startButtons({ saved }: ScreenData, actions: UiActions): HTMLElement[] {
  if (!saved) return [primary('시작 (Enter)', () => actions.openSelect())];
  return [
    primary(`이어하기 (${runLabel(saved)})`, () => actions.continueRun()),
    button('새로 시작', () => actions.openSelect()),
  ];
}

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

export function selectScreen(data: ScreenData, actions: UiActions): HTMLElement {
  const cards = data.characters.map(({ data: character, unlocked, last }) => {
    const condition = character.unlockedBy
      ? `「${bossData(character.unlockedBy).name}」을(를) 처치하면 풀립니다.`
      : '';
    const card = h(
      'button',
      {
        class: unlocked ? 'card' : 'card locked',
        onClick: () => actions.start(character.id),
      },
      ...(unlocked ? [] : [h('span', { class: 'badge' }, '잠김')]),
      h('strong', {}, character.name),
      h('span', { class: 'change' }, `시작 무기: ${weaponData(character.weapon).name}`),
      h('span', { class: 'text' }, unlocked ? character.text : condition),
    );
    card.setAttribute('aria-disabled', String(!unlocked));
    if (last) card.dataset.autofocus = 'true';
    return card;
  });
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '캐릭터 선택'),
    h('p', { class: 'dim' }, '방향키로 고르고 Enter로 시작합니다.'),
    h('div', { class: 'cards' }, ...cards),
    button('뒤로 (ESC)', () => actions.back()),
  );
}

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
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '영구 강화'),
    h('p', { class: 'gold' }, `가진 골드 ${data.gold}`),
    h('div', { class: 'lines' }, ...rows),
    h('p', { class: 'dim small' }, '위아래로 고르고 Enter로 삽니다. 다음 판부터 적용됩니다.'),
    button('뒤로 (ESC)', () => actions.back()),
    ...unsaved(data).map((text) => h('p', { class: 'small warn' }, text)),
  );
}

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
