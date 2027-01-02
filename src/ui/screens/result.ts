/** 결과 화면: 골드 · 기록 · 무기별 피해. */
import { bossData } from '../../data/bosses.ts';
import { characterData } from '../../data/characters.ts';
import { LOOP_FORMS } from '../../data/lasso.ts';
import { passiveData } from '../../data/passives.ts';
import { stageData } from '../../data/stages/index.ts';
import { STAMP_GOLD, stampData } from '../../data/stamps.ts';
import { WEAPONS, weaponData } from '../../data/weapons.ts';
import type { DamageSource, GameState } from '../../sim/types.ts';
import { button, clock, h, primary } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import type { Art, ScreenData, Settlement, UiActions } from '../view.ts';
import { facts } from './facts.ts';

/** 수정액은 피해를 적지 않는다. */
function sourceName(source: Exclude<DamageSource, 'item'>): string {
  if (source === 'loop') return '올가미';
  if (source === 'paint') return '물감';
  if (source === 'splash') return LOOP_FORMS.splash.name;
  return source === 'echo' ? passiveData('echo').name : weaponData(source).name;
}

function damageRows(state: Readonly<GameState>): [string, string][] {
  const { damage } = state.stats;
  const sources: Exclude<DamageSource, 'item'>[] = [
    'loop',
    'echo',
    'splash',
    'paint',
    ...WEAPONS.map((weapon) => weapon.id),
  ];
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

/** 이 판으로 새로 풀린 것들. 같은 갈래는 한 마디로 묶고, 처음 이긴 판에는 여럿이라 옆으로 늘어놓는다. */
function openings({ stages, unlocked, openedTier, inks }: Settlement): HTMLElement[] {
  const names = (list: readonly string[]) => list.join(' · ');
  const lines: string[] = [];
  if (stages.length > 0) lines.push(`새 지면이 열렸습니다: ${names(stages)} (캐릭터 선택)`);
  if (openedTier !== null) lines.push(`덧칠 ${openedTier}단계를 고를 수 있습니다`);
  if (unlocked.length > 0) lines.push(`새 캐릭터: ${names(unlocked)}`);
  if (inks.length > 0) lines.push(`새 선 색: ${names(inks)} (설정)`);
  if (lines.length === 0) return [];
  return [
    h('div', { class: 'openings' }, ...lines.map((line) => h('p', { class: 'unlock' }, line))),
  ];
}

/** 낙서 아래 줄: 지면 · 캐릭터 · 덧칠 · 버틴 시간 · 올가미 · 처치 */
function caption({ config, stats, time }: Readonly<GameState>): string {
  return [
    stageData(config.stage).name,
    characterData(config.characterId).name,
    ...(config.tier > 0 ? [`덧칠 ${config.tier}`] : []),
    clock(time),
    `올가미 ${stats.loops}번`,
    `처치 ${stats.kills}`,
  ].join(' · ');
}

function doodleFigure(
  state: Readonly<GameState>,
  data: ScreenData,
  actions: UiActions,
  art: Art,
): HTMLElement {
  const picture = art.doodle(state, caption(state), data.settings);
  picture.className = 'doodle-picture';
  return h(
    'figure',
    { class: 'doodle' },
    picture,
    button('그림 저장', () => actions.saveDoodle(picture)),
  );
}

export function resultScreen(
  state: Readonly<GameState>,
  data: ScreenData,
  actions: UiActions,
  art: Art,
): HTMLElement {
  const { stats, player, time } = state;
  const settlement: Settlement = data.settlement ?? {
    outcome: 'dead',
    earned: 0,
    unlocked: [],
    tier: 0,
    stamps: [],
    openedTier: null,
    stages: [],
    inks: [],
  };
  const bosses = stats.bosses.map((id) => bossData(id).name).join(' · ');
  const bonus = stats.bonusGold > 0 ? ` (보스 · 선택 몫 ${stats.bonusGold} 포함)` : '';
  const coat: [string, string][] = settlement.tier > 0 ? [['덧칠', `${settlement.tier}단계`]] : [];
  const summary: [string, string][] = [
    ['지면', stageData(state.config.stage).name],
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
    h(
      'div',
      { class: 'build' },
      facts(summary),
      facts(damageRows(state)),
      doodleFigure(state, data, actions, art),
    ),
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
