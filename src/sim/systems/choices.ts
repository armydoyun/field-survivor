/** 레벨업 때 나올 선택지를 뽑는다. */
import { LASSO, LOOP_FORM_IDS } from '../../data/lasso.ts';
import { PASSIVES } from '../../data/passives.ts';
import { LEVELING } from '../../data/rules.ts';
import { WEAPONS, weaponData } from '../../data/weapons.ts';
import { healRate } from '../healing.ts';
import { nextRandom } from '../rng.ts';
import type { Choice, GameState } from '../types.ts';

/** 지금 나올 수 있는 무기 · 도구 · 올가미 레벨. 칸이 차면 가진 것만, 끝까지 키운 것은 뺀다. */
export function availableChoices(state: GameState): Choice[] {
  const pool: Choice[] = [];
  for (const { id, levels } of WEAPONS) {
    const owned = state.weapons.find((slot) => slot.id === id);
    if (!owned && state.weapons.length >= LEVELING.weaponSlots) continue;
    const level = (owned?.level ?? 0) + 1;
    if (level <= levels.length) pool.push({ kind: 'weapon', id, level });
  }
  for (const { id, maxLevel } of PASSIVES) {
    const owned = state.passives.find((slot) => slot.id === id);
    if (!owned && state.passives.length >= LEVELING.passiveSlots) continue;
    const level = (owned?.level ?? 0) + 1;
    if (level <= maxLevel) pool.push({ kind: 'passive', id, level });
  }
  const { level } = state.lasso;
  if (level < LASSO.levels.length) pool.push({ kind: 'lasso', level: level + 1, form: '' });
  return pool;
}

/** 올가미의 완성 둘. 무기의 완성형처럼 고를 때까지 맨 앞에 나온다. */
function formChoices({ lasso }: GameState): Choice[] {
  if (lasso.form || lasso.level < LASSO.levels.length) return [];
  return LOOP_FORM_IDS.map((form) => ({ kind: 'lasso', level: lasso.level + 1, form }));
}

/** Lv5가 된 무기의 두 갈래. 고를 때까지 선택지마다 맨 앞에 나온다. */
function evolutionChoices(state: GameState): Choice[] {
  const slot = state.weapons.find(({ id, level, evolution }) => {
    const data = weaponData(id);
    return !evolution && data.evolutions !== undefined && level >= data.levels.length;
  });
  if (!slot) return [];
  return [
    { kind: 'evolve', id: slot.id, branch: 'A' },
    { kind: 'evolve', id: slot.id, branch: 'B' },
  ];
}

export function rollChoices(state: GameState): Choice[] {
  const pool = availableChoices(state);
  const picked = evolutionChoices(state);
  const forms = formChoices(state);
  // 둘 중 하나를 고르는 것이므로 두 자리가 없으면 다음 레벨업으로 미룬다.
  if (picked.length + forms.length <= LEVELING.choices) picked.push(...forms);
  while (picked.length < LEVELING.choices && pool.length > 0) {
    const index = Math.floor(nextRandom(state) * pool.length);
    picked.push(...pool.splice(index, 1));
  }
  const spare: Choice[] = [
    // 카드에 보이는 수가 실제로 찬다.
    { kind: 'heal', amount: LEVELING.heal * healRate(state) },
    { kind: 'gold', amount: LEVELING.gold },
  ];
  return [...picked, ...spare.slice(0, LEVELING.choices - picked.length)];
}
