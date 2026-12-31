/** 결과 화면: 골드 · 기록 · 무기별 피해. */
import { bossData } from '../../data/bosses.ts';
import { passiveData } from '../../data/passives.ts';
import { WEAPONS, weaponData } from '../../data/weapons.ts';
import type { DamageSource, GameState } from '../../sim/types.ts';
import { button, clock, h, primary } from '../dom.ts';
import type { ScreenData, UiActions } from '../view.ts';
import { facts } from './facts.ts';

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
