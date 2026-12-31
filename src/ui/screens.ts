import { bossData } from '../data/bosses.ts';
import { passiveData } from '../data/passives.ts';
import { PLAYER } from '../data/rules.ts';
import { WEAPONS, weaponData } from '../data/weapons.ts';
import { loopDamage, magnetRadius, weaponStats } from '../sim/index.ts';
import type { DamageSource, GameState } from '../sim/types.ts';
import { cardText, formatValue, passiveChange } from './cards.ts';
import { button, clock, h, primary } from './dom.ts';
import type { ScreenData, UiActions } from './view.ts';

function facts(rows: readonly (readonly [string, string])[]): HTMLElement {
  return h(
    'dl',
    { class: 'facts' },
    ...rows.flatMap(([name, value]) => [h('dt', {}, name), h('dd', {}, value)]),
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
  const again = button(`새로고침 (R) · ${rerolls}번 남음`, () => actions.reroll());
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

function weaponRows(state: Readonly<GameState>): [string, string][] {
  const weapons = state.weapons.map((slot): [string, string] => {
    const data = weaponData(slot.id);
    const stats = weaponStats(slot, state.mods);
    const name = slot.evolution ? data.evolutions?.[slot.evolution].name : undefined;
    const parts = [
      `피해 ${formatValue(stats.damage, 'number')}`,
      `주기 ${formatValue(stats.interval, 'seconds')}`,
    ];
    if (stats.count > 1) parts.push(`개수 ${formatValue(stats.count, 'number')}`);
    return [`${name ?? data.name} Lv${slot.level}`, parts.join(' · ')];
  });
  const trail = Math.round(state.trail.maxLength);
  const loop = formatValue(loopDamage(state), 'number');
  return [...weapons, ['올가미', `피해 ${loop} · 선 ${trail}`]];
}

function bodyRows(state: Readonly<GameState>): [string, string][] {
  const passives = state.passives.map((slot): [string, string] => [
    `${passiveData(slot.id).name} Lv${slot.level}`,
    passiveChange(slot.id, slot.level).replace(/[^ ]+ → /g, ''),
  ]);
  const speed = Math.round(PLAYER.speed * (1 + state.mods.speed));
  return [
    ...passives,
    ['이동 속도', String(speed)],
    ['흡수 반경', String(Math.round(magnetRadius(state)))],
    ['새로고침', `${state.player.rerolls}번`],
  ];
}

export function pauseScreen(state: Readonly<GameState>, actions: UiActions): HTMLElement {
  const { hp, maxHp, level } = state.player;
  return h(
    'section',
    { class: 'screen veil' },
    h('h2', {}, '일시정지'),
    h('p', { class: 'dim' }, `레벨 ${level} · 체력 ${Math.ceil(hp)} / ${maxHp}`),
    h('div', { class: 'build' }, facts(weaponRows(state)), facts(bodyRows(state))),
    h(
      'div',
      { class: 'row' },
      primary('계속 (ESC)', () => actions.resume()),
      button('설정', () => actions.openSettings()),
      button('포기', () => actions.quit()),
    ),
  );
}

function sourceName(source: DamageSource): string {
  if (source === 'loop') return '올가미';
  return source === 'echo' ? passiveData('echo').name : weaponData(source).name;
}

function damageRows(state: Readonly<GameState>): [string, string][] {
  const { damage } = state.stats;
  const sources: DamageSource[] = ['loop', 'echo', ...WEAPONS.map((weapon) => weapon.id)];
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

const HEADINGS = { won: '끝까지 버텼다', dead: '지워졌다', quit: '여기서 접었다' } as const;

export function resultScreen(
  state: Readonly<GameState>,
  data: ScreenData,
  actions: UiActions,
): HTMLElement {
  const { stats, player, time } = state;
  const settlement = data.settlement ?? {
    outcome: 'dead',
    earned: 0,
    unlocked: [],
    tier: 0,
    stamps: [],
  };
  const bosses = stats.bosses.map((id) => bossData(id).name).join(' · ');
  const bonus = stats.bonusGold > 0 ? ` (보스 · 선택 몫 ${stats.bonusGold} 포함)` : '';
  const summary: [string, string][] = [
    ['레벨', String(player.level)],
    ['처치', String(stats.kills)],
    ['올가미', `${stats.loops}번 · 한 번에 최고 ${stats.loopBest}`],
    ['잡은 보스', bosses || '없음'],
    ['얻은 골드', `+${settlement.earned}${bonus}`],
    ['가진 골드', String(data.gold)],
  ];
  return h(
    'section',
    { class: 'screen veil' },
    h('h2', {}, HEADINGS[settlement.outcome]),
    h('p', { class: 'big' }, clock(time)),
    ...settlement.unlocked.map((name) => h('p', { class: 'unlock' }, `새 캐릭터: ${name}`)),
    h('div', { class: 'build' }, facts(summary), facts(damageRows(state))),
    h(
      'div',
      { class: 'row' },
      primary('다시 시작 (Enter)', () => actions.start()),
      button('캐릭터 선택', () => actions.openSelect()),
      button('영구 강화', () => actions.openUpgrade()),
      button('제목으로', () => actions.openTitle()),
    ),
  );
}
