import { WEAPONS, weaponData } from '../data/weapons.ts';
import { passiveData } from '../data/passives.ts';
import { earnedGold, loopDamage, weaponStats } from '../sim/index.ts';
import type { DamageSource, GameState } from '../sim/types.ts';
import { cardText, formatValue, passiveChange } from './cards.ts';
import { clock, h } from './dom.ts';

/** 화면이 바깥에 부탁하는 일 */
export interface UiActions {
  start(): void;
  choose(index: number): void;
  reroll(): void;
  resume(): void;
  quit(): void;
}

/** 화면이 뜨면 이 버튼에 초점이 간다. Enter로 바로 누를 수 있다. */
function primary(label: string, onClick: () => void): HTMLElement {
  const button = h('button', { class: 'primary', onClick }, label);
  button.dataset.autofocus = 'true';
  return button;
}

function facts(rows: readonly (readonly [string, string])[]): HTMLElement {
  return h(
    'dl',
    { class: 'facts' },
    ...rows.flatMap(([name, value]) => [h('dt', {}, name), h('dd', {}, value)]),
  );
}

export function titleScreen(actions: UiActions): HTMLElement {
  return h(
    'section',
    { class: 'screen title' },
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
    primary('시작 (Enter)', actions.start),
    h('p', { class: 'dim small' }, 'ESC 일시정지 · F9 즉시 숨기기 · M 소리'),
  );
}

export function choiceScreen(state: Readonly<GameState>, actions: UiActions): HTMLElement {
  const cards = (state.choices ?? []).map((choice, index) => {
    const { badge, title, change, text } = cardText(choice);
    return h(
      'button',
      { class: `card ${choice.kind}`, onClick: () => actions.choose(index) },
      h('span', { class: 'key' }, String(index + 1)),
      h('span', { class: 'badge' }, badge),
      h('strong', {}, title),
      h('span', { class: 'change' }, change),
      h('span', { class: 'text' }, text),
    );
  });
  const { rerolls, level } = state.player;
  const again = h(
    'button',
    { class: 'plain', onClick: actions.reroll },
    `새로고침 (R) · ${rerolls}번 남음`,
  );
  again.disabled = rerolls <= 0;
  return h(
    'section',
    { class: 'screen veil' },
    h('h2', {}, `레벨 ${level}`),
    h('p', { class: 'dim' }, '하나를 고르세요. 숫자 키로도 고를 수 있습니다.'),
    h('div', { class: 'cards' }, ...cards),
    again,
  );
}

function buildRows(state: Readonly<GameState>): [string, string][] {
  const weapons = state.weapons.map((slot): [string, string] => {
    const stats = weaponStats(slot, state.mods);
    const damage = formatValue(stats.damage, 'number');
    const interval = formatValue(stats.interval, 'seconds');
    return [`${weaponData(slot.id).name} Lv${slot.level}`, `피해 ${damage} · 주기 ${interval}`];
  });
  const passives = state.passives.map((slot): [string, string] => [
    `${passiveData(slot.id).name} Lv${slot.level}`,
    passiveChange(slot.id, slot.level).replace(/[^ ]+ → /g, ''),
  ]);
  const trail = Math.round(state.trail.maxLength);
  const loop = formatValue(loopDamage(state), 'number');
  return [...weapons, ['올가미', `피해 ${loop} · 선 ${trail}`], ...passives];
}

export function pauseScreen(state: Readonly<GameState>, actions: UiActions): HTMLElement {
  const { hp, maxHp, level } = state.player;
  return h(
    'section',
    { class: 'screen veil' },
    h('h2', {}, '일시정지'),
    h('p', { class: 'dim' }, `레벨 ${level} · 체력 ${Math.ceil(hp)} / ${maxHp}`),
    facts(buildRows(state)),
    h(
      'div',
      { class: 'row' },
      primary('계속 (ESC)', actions.resume),
      h('button', { class: 'plain', onClick: actions.quit }, '포기'),
    ),
  );
}

function sourceName(source: DamageSource): string {
  return source === 'loop' ? '올가미' : weaponData(source).name;
}

function damageRows(state: Readonly<GameState>): [string, string][] {
  const { damage } = state.stats;
  const sources: DamageSource[] = ['loop', ...WEAPONS.map((weapon) => weapon.id)];
  const total = sources.reduce((sum, source) => sum + (damage[source] ?? 0), 0);
  return sources
    .filter((source) => (damage[source] ?? 0) > 0)
    .sort((a, b) => (damage[b] ?? 0) - (damage[a] ?? 0))
    .map((source) => {
      const amount = damage[source] ?? 0;
      return [
        `${sourceName(source)} 피해`,
        `${Math.round(amount)} (${Math.round((100 * amount) / total)}%)`,
      ];
    });
}

export function resultScreen(state: Readonly<GameState>, actions: UiActions): HTMLElement {
  const { stats, player, status, time } = state;
  return h(
    'section',
    { class: 'screen veil' },
    h('h2', {}, status === 'won' ? '끝까지 버텼다' : '지워졌다'),
    h('p', { class: 'big' }, clock(time)),
    facts([
      ['레벨', String(player.level)],
      ['처치', String(stats.kills)],
      ['올가미', `${stats.loops}번 · 한 번에 최고 ${stats.loopBest}`],
      ...damageRows(state),
      ['골드', String(earnedGold(state))],
    ]),
    h(
      'div',
      { class: 'row' },
      primary('다시 시작 (Enter)', actions.start),
      h('button', { class: 'plain', onClick: actions.quit }, '제목으로'),
    ),
  );
}
