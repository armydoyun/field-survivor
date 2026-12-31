/** 결과 화면: 골드 · 기록 · 무기별 피해. */
import { bossData } from '../../data/bosses.ts';
import { passiveData } from '../../data/passives.ts';
import { STAMP_GOLD, stampData } from '../../data/stamps.ts';
import { WEAPONS, weaponData } from '../../data/weapons.ts';
import type { DamageSource, GameState } from '../../sim/types.ts';
import { button, clock, h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { ScreenData, Settlement, UiActions } from '../view.ts';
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

/** 새 도장마다 도장 모양과 골드 */
function stampRow({ stamps }: Settlement): HTMLElement[] {
  if (stamps.length === 0) return [];
  const marks = stamps.map((id) => h('span', { class: 'mark' }, stampData(id).name));
  const gold = `새 도장 ${stamps.length}개 · 골드 +${stamps.length * STAMP_GOLD}`;
  return [h('div', { class: 'new-stamps' }, ...marks, h('p', { class: 'small' }, gold))];
}

/** 이 판으로 새로 풀린 것들 */
function openings({ unlocked, openedTier, inks }: Settlement): HTMLElement[] {
  const lines = unlocked.map((name) => `새 캐릭터: ${name}`);
  if (openedTier !== null) lines.push(`덧칠 ${openedTier}단계를 고를 수 있습니다`);
  lines.push(...inks.map((name) => `새 선 색: ${name} (설정)`));
  return lines.map((line) => h('p', { class: 'unlock' }, line));
}

export function resultScreen(
  state: Readonly<GameState>,
  data: ScreenData,
  actions: UiActions,
): HTMLElement {
  const { stats, player, time } = state;
  const settlement: Settlement = data.settlement ?? {
    outcome: 'dead',
    earned: 0,
    unlocked: [],
    tier: 0,
    stamps: [],
    openedTier: null,
    inks: [],
  };
  const bosses = stats.bosses.map((id) => bossData(id).name).join(' · ');
  const bonus = stats.bonusGold > 0 ? ` (보스 · 선택 몫 ${stats.bonusGold} 포함)` : '';
  const coat: [string, string][] = settlement.tier > 0 ? [['덧칠', `${settlement.tier}단계`]] : [];
  const summary: [string, string][] = [
    ...coat,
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
    ...openings(settlement),
    ...stampRow(settlement),
    h('div', { class: 'build' }, facts(summary), facts(damageRows(state))),
    h(
      'div',
      { class: 'row' },
      primary(withKey('다시 시작', 'Enter', data.touch), () => actions.start()),
      button('캐릭터 선택', () => actions.openSelect()),
      button('영구 강화', () => actions.openUpgrade()),
      button('제목으로', () => actions.openTitle()),
    ),
  );
}
