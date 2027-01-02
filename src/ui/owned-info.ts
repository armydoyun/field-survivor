/** 가진 것의 설명 글. 아이콘의 작은 설명(tooltip.ts)과 일시정지 화면이 함께 쓴다. 숫자는 모두 data · sim에서 만든다. */
import { LASSO, LASSO_MAX, LOOP_FORMS, LOOP_FORM_IDS } from '../data/lasso.ts';
import { passiveBonus, passiveData } from '../data/passives.ts';
import { PLAYER } from '../data/rules.ts';
import { MODIFIER_LABELS, STAT_LABELS } from '../data/stat-labels.ts';
import type { ModifierId, StatId, WeaponData } from '../data/schema.ts';
import { weaponData } from '../data/weapons.ts';
import {
  loopBossDamage,
  loopCooldown,
  loopDamage,
  loopPull,
  magnetRadius,
  splashDamage,
  weaponStats,
} from '../sim/index.ts';
import type { Choice, GameState, PassiveSlot, WeaponSlot, WeaponStats } from '../sim/types.ts';
import {
  formatBonus,
  formatValue,
  lassoChange,
  passiveChange,
  statChanges,
  statText,
} from './cards.ts';

/** 올가미의 하는 일. 도감도 같은 글을 쓴다. */
export const LOOP_TEXT = '지나온 선에 다시 닿아 고리를 만들면 안에 갇힌 것이 지워진다.';

export interface Info {
  /** 'weapon:pencil' · 'passive:lead' · 'loop' · 'me'. 아이콘과 목록이 같은 것을 가리킨다. */
  key: string;
  /** 목록의 그림. 나는 없다. */
  icon: Choice | null;
  /** 목록의 글이자 작은 설명의 제목: "연필 Lv3" */
  name: string;
  /** 자세한 설명의 제목: "연필 Lv3 / 5" */
  title: string;
  text: string;
  /** 지금 수치 */
  now: string;
  /** 다음 레벨에 바뀌는 것. 없으면 빈 글 */
  next: string;
  /** 자세한 설명에만 있는 줄: 완성형 안내 */
  more: string[];
  /** 자세한 설명의 마지막 줄: 이번 판에서 준 피해 */
  foot: string;
}

export const weaponKey = (id: string): string => `weapon:${id}`;
export const passiveKey = (id: string): string => `passive:${id}`;

function dealt(amount: number): string {
  return `이번 판에서 준 피해 ${Math.round(amount).toLocaleString('en-US')}`;
}

/** 이 무기에서 뜻이 있는 칸만: 0은 빼고, 하나뿐인 개수 · 겹과 범위가 아닌 반경(발사체 크기)도 뺀다. */
function weaponNow(data: WeaponData, stats: WeaponStats): string {
  const parts: string[] = [];
  for (const key of Object.keys(STAT_LABELS) as StatId[]) {
    const label = STAT_LABELS[key];
    const value = stats[key];
    if (!label || value === 0) continue;
    if (key === 'radius' && !data.areaStats.includes(key)) continue;
    if ((key === 'count' || key === 'rings' || key === 'burst') && value <= 1) continue;
    parts.push(`${label.name} ${statText(key, value, label.unit)}`);
  }
  return parts.join(' · ');
}

function weaponInfo(state: Readonly<GameState>, slot: WeaponSlot): Info {
  const data = weaponData(slot.id);
  const { level, evolution, id } = slot;
  const top = data.levels.length;
  const evolved = evolution ? data.evolutions?.[evolution] : undefined;
  const name = `${evolved?.name ?? data.name} Lv${level}`;
  const now = weaponStats(slot, state.mods);
  const next =
    level < top
      ? `다음 Lv${level + 1}: ${statChanges(now, weaponStats({ ...slot, level: level + 1 }, state.mods))}`
      : '';
  const more: string[] = [];
  if (!evolved && data.evolutions) {
    more.push(
      level < top
        ? `Lv${top}를 채우면 둘 중 하나로 완성`
        : '레벨업에서 완성형 두 갈래 중 하나를 고릅니다',
      ...Object.values(data.evolutions).map((branch) => `${branch.name}: ${branch.text}`),
    );
  }
  return {
    key: weaponKey(id),
    icon: evolution ? { kind: 'evolve', id, branch: evolution } : { kind: 'weapon', id, level },
    name,
    title: `${name} / ${top}`,
    text: evolved?.text ?? data.text,
    now: weaponNow(data, now),
    next,
    more,
    foot: dealt(state.stats.damage[id] ?? 0),
  };
}

function passiveInfo({ id, level }: PassiveSlot): Info {
  const data = passiveData(id);
  const bonus = passiveBonus(data, level);
  const now = (Object.keys(bonus) as ModifierId[]).map((key) => {
    const { name, unit } = MODIFIER_LABELS[key];
    return `${name} ${formatBonus(bonus[key] ?? 0, unit)}`;
  });
  const name = `${data.name} Lv${level}`;
  return {
    key: passiveKey(id),
    icon: { kind: 'passive', id, level },
    name,
    title: `${name} / ${data.maxLevel}`,
    text: data.text,
    now: now.join(' · '),
    next: level < data.maxLevel ? `다음 Lv${level + 1}: ${passiveChange(id, level + 1)}` : '',
    more: level < data.maxLevel ? [] : ['끝까지 키웠습니다'],
    foot: '',
  };
}

function loopInfo(state: Readonly<GameState>): Info {
  const { damage } = state.stats;
  const hit = loopDamage(state);
  const now = [
    `피해 ${formatValue(hit, 'number')}`,
    `선 ${Math.round(state.trail.maxLength)}`,
    `조이는 거리 ${loopPull(state)}`,
    `재사용 ${formatValue(loopCooldown(state), 'seconds')}`,
  ];
  const more = [`보스에게 주는 피해 ${formatValue(loopBossDamage(state), 'number')}`];
  if (state.mods.echo > 0) {
    more.push(`덧그린 고리의 피해 ${formatValue(hit * state.mods.echo, 'number')}`);
  }
  const { level, form } = state.lasso;
  const done = form ? LOOP_FORMS[form] : null;
  const name = `${done?.name ?? '올가미'} Lv${level}`;
  if (form === 'splash') more.push(`튄 얼룩의 피해 ${formatValue(splashDamage(state), 'number')}`);
  if (!done) {
    more.push(
      level < LASSO.levels.length
        ? `Lv${LASSO_MAX}에서 둘 중 하나로 완성`
        : '레벨업에서 완성 둘 중 하나를 고릅니다',
      ...LOOP_FORM_IDS.map((id) => `${LOOP_FORMS[id].name}: ${LOOP_FORMS[id].text}`),
    );
  }
  return {
    key: 'loop',
    icon: { kind: 'lasso', level, form },
    name,
    title: `${name} / ${LASSO_MAX}`,
    text: done?.text ?? LOOP_TEXT,
    now: now.join(' · '),
    next: level < LASSO.levels.length ? `다음 Lv${level + 1}: ${lassoChange(level + 1)}` : '',
    more,
    foot: dealt((damage.loop ?? 0) + (damage.echo ?? 0) + (damage.splash ?? 0)),
  };
}

function bodyInfo(state: Readonly<GameState>): Info {
  const speed = Math.round(PLAYER.speed * (1 + state.mods.speed));
  return {
    key: 'me',
    icon: null,
    name: '나',
    title: '나',
    text: '지금 능력치.',
    now: `이동 속도 ${speed} · 흡수 반경 ${Math.round(magnetRadius(state))}`,
    next: '',
    more: [`새로고침 ${state.player.rerolls}번`],
    foot: '',
  };
}

/** 가진 것 전부. 무기 → 도구 → 올가미 → 나 차례이고 일시정지 화면의 목록이 이 순서다. */
export function ownedInfo(state: Readonly<GameState>): Info[] {
  return [
    ...state.weapons.map((slot) => weaponInfo(state, slot)),
    ...state.passives.map(passiveInfo),
    loopInfo(state),
    bodyInfo(state),
  ];
}
