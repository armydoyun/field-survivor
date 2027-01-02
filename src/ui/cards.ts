/** 선택지를 글로: 이름 · 바뀌는 수치 · 단위. */
import { LASSO, LOOP_FORMS } from '../data/lasso.ts';
import { MODIFIER_LABELS, STAT_LABELS } from '../data/stat-labels.ts';
import type { Label } from '../data/stat-labels.ts';
import { passiveBonus, passiveData } from '../data/passives.ts';
import type { ModifierId, StatId } from '../data/schema.ts';
import { THROUGH, weaponData } from '../data/weapons.ts';
import { lassoRank, levelStats } from '../sim/index.ts';
import type { Choice, PassiveId, WeaponId, WeaponStats } from '../sim/types.ts';

/** 카드 한 장에 쓰는 글. 숫자는 모두 데이터에서 만든다. */
export interface CardText {
  badge: string;
  title: string;
  /** "지금 → 다음" 한 줄 */
  change: string;
  /** 처음 얻는 것과 완성형에만 있는 설명. 없으면 빈 글 */
  text: string;
}

/** 처음 얻는 무기의 카드에 보이는 칸 */
const FIRST_STATS: readonly StatId[] = ['damage', 'interval', 'radius'];
/** 완성형의 카드에 적는 수치의 수. 나머지 특징은 설명이 말한다. */
const EVOLVE_STATS = 3;

function round(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function formatValue(value: number, unit: Label['unit']): string {
  if (unit === 'percent') return `${value < 0 ? '-' : '+'}${round(Math.abs(value) * 100)}%`;
  if (unit === 'seconds') return `${round(value)}초`;
  if (unit === 'degrees') return `${round(value)}°`;
  return round(value);
}

/** 도구와 영구 강화처럼 더해지는 값. 언제나 부호를 붙인다. */
export function formatBonus(value: number, unit: Label['unit']): string {
  return unit === 'percent' || value < 0
    ? formatValue(value, unit)
    : `+${formatValue(value, unit)}`;
}

export function statText(key: StatId, value: number, unit: Label['unit']): string {
  return key === 'pierce' && value >= THROUGH ? '끝까지' : formatValue(value, unit);
}

/** 바뀌는 칸을 STAT_LABELS의 순서(중요한 것부터)로 limit개까지 적는다. */
export function statChanges(before: WeaponStats, after: WeaponStats, limit = Infinity): string {
  const parts: string[] = [];
  for (const key of Object.keys(STAT_LABELS) as StatId[]) {
    const label = STAT_LABELS[key];
    if (!label || before[key] === after[key]) continue;
    const from = statText(key, before[key], label.unit);
    parts.push(`${label.name} ${from} → ${statText(key, after[key], label.unit)}`);
  }
  return parts.slice(0, limit).join(' · ');
}

function weaponCard(id: WeaponId, level: number): CardText {
  const data = weaponData(id);
  const { name, text } = data;
  const after = levelStats(data, level);
  if (level > 1) {
    const change = statChanges(levelStats(data, level - 1), after);
    return { badge: `무기 Lv${level}`, title: name, change, text: '' };
  }
  const parts: string[] = [];
  for (const key of FIRST_STATS) {
    const label = STAT_LABELS[key];
    // 반경은 범위가 있는 무기에서만 뜻이 있다.
    if (!label || after[key] === 0 || (key === 'radius' && !data.areaStats.includes(key))) continue;
    parts.push(`${label.name} ${formatValue(after[key], label.unit)}`);
  }
  return { badge: '새 무기', title: name, change: parts.join(' · '), text };
}

export function passiveChange(id: PassiveId, level: number): string {
  const data = passiveData(id);
  const [before, bonus] = [passiveBonus(data, level - 1), passiveBonus(data, level)];
  const parts = (Object.keys(bonus) as ModifierId[]).map((key) => {
    const { name, unit } = MODIFIER_LABELS[key];
    const after = formatBonus(bonus[key] ?? 0, unit);
    if (level === 1) return `${name} ${after}`;
    return `${name} ${formatBonus(before[key] ?? 0, unit)} → ${after}`;
  });
  return parts.join(' · ');
}

function evolveCard(id: WeaponId, branch: 'A' | 'B'): CardText {
  const data = weaponData(id);
  const evolution = data.evolutions?.[branch];
  if (!evolution) throw new Error(`완성형 데이터가 없다: ${id} ${branch}`);
  const before = levelStats(data, data.levels.length);
  const change = statChanges(before, { ...before, ...evolution.stats }, EVOLVE_STATS);
  return { badge: `${data.name} 완성형`, title: evolution.name, change, text: evolution.text };
}

/** 완성 직전 단계의 조이는 거리 → 완성의 거리 */
function formChange(form: keyof typeof LOOP_FORMS): string {
  if (form === 'splash') {
    return `튄 피해 올가미의 ${Math.round(LOOP_FORMS.splash.rate * 100)}%`;
  }
  return `조이는 거리 ${lassoRank(LASSO.levels.length).pull} → ${LOOP_FORMS.swirl.pull}px`;
}

/** 그 레벨에 오르면 바뀌는 것 */
export function lassoChange(level: number): string {
  const [before, after] = [lassoRank(level - 1), lassoRank(level)];
  if (before.pull !== after.pull) return `조이는 거리 ${before.pull} → ${after.pull}px`;
  const length = formatBonus(after.trail, 'percent');
  return before.trail === 0
    ? `선 길이 ${length}`
    : `선 길이 ${formatBonus(before.trail, 'percent')} → ${length}`;
}

function lassoCard(level: number, form: keyof typeof LOOP_FORMS | ''): CardText {
  if (form) {
    const { name, text } = LOOP_FORMS[form];
    return { badge: '올가미 완성', title: name, change: formChange(form), text };
  }
  const longer = lassoRank(level).pull === lassoRank(level - 1).pull;
  const text = longer
    ? '선이 길어져 더 넓게 두를 수 있다.'
    : '고리가 닫힐 때 바깥의 적을 더 멀리서 당겨 온다.';
  return { badge: `올가미 Lv${level}`, title: '올가미', change: lassoChange(level), text };
}

/** 두 갈래 가운데 하나를 고르는 마지막 것(무기의 완성형 · 올가미의 완성) */
export function isFinal(choice: Choice): boolean {
  return choice.kind === 'evolve' || (choice.kind === 'lasso' && choice.form !== '');
}

export function cardText(choice: Choice): CardText {
  switch (choice.kind) {
    case 'weapon':
      return weaponCard(choice.id, choice.level);
    case 'passive': {
      const { name, text } = passiveData(choice.id);
      const change = passiveChange(choice.id, choice.level);
      if (choice.level === 1) return { badge: '새 도구', title: name, change, text };
      return { badge: `도구 Lv${choice.level}`, title: name, change, text: '' };
    }
    case 'evolve':
      return evolveCard(choice.id, choice.branch);
    case 'lasso':
      return lassoCard(choice.level, choice.form);
    case 'heal':
      return {
        badge: '쉬어 가기',
        title: '숨 고르기',
        change: `체력 +${choice.amount}`,
        text: '',
      };
    case 'gold':
      return {
        badge: '쉬어 가기',
        title: '잔돈',
        change: `골드 +${choice.amount}`,
        text: '',
      };
  }
}
