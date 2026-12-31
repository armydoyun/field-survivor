/** 일시정지 화면과 지금 능력치. */
import { passiveData } from '../../data/passives.ts';
import { PLAYER } from '../../data/rules.ts';
import { stageData } from '../../data/stages/index.ts';
import { weaponData } from '../../data/weapons.ts';
import { loopDamage, magnetRadius, weaponStats } from '../../sim/index.ts';
import type { GameState } from '../../sim/types.ts';
import { formatValue, passiveChange } from '../cards.ts';
import { button, h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { ScreenData, UiActions } from '../view.ts';
import { facts } from './facts.ts';
import { coatText } from './notes.ts';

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

export function pauseScreen(
  state: Readonly<GameState>,
  { touch }: ScreenData,
  actions: UiActions,
): HTMLElement {
  const { hp, maxHp, level } = state.player;
  const { tier, stage } = state.config;
  const coat = tier > 0 ? [h('p', { class: 'small' }, `덧칠 ${tier} · ${coatText(tier)}`)] : [];
  return h(
    'section',
    { class: 'screen veil' },
    h('h2', {}, '일시정지'),
    h(
      'p',
      { class: 'dim' },
      `${stageData(stage).name} · 레벨 ${level} · 체력 ${Math.ceil(hp)} / ${maxHp}`,
    ),
    ...coat,
    h('div', { class: 'build' }, facts(weaponRows(state)), facts(bodyRows(state))),
    h(
      'div',
      { class: 'row' },
      primary(withKey('계속', 'ESC', touch), () => actions.resume()),
      button('설정', () => actions.openSettings()),
      button('포기', () => actions.quit()),
    ),
  );
}
