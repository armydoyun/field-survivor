import { PASSIVES } from '../../data/passives.ts';
import { GOLD, LEVELING } from '../../data/rules.ts';
import { WEAPONS, weaponData } from '../../data/weapons.ts';
import { computeMods } from '../mods.ts';
import { nextRandom } from '../rng.ts';
import { newWeapon, xpToNext } from '../state.ts';
import type { Choice, GameState } from '../types.ts';

const SECONDS_PER_MINUTE = 60;

/** 지금 나올 수 있는 무기 · 도구. 칸이 차면 가진 것만, 끝까지 키운 것은 뺀다. */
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
  return pool;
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

function rollChoices(state: GameState): Choice[] {
  const pool = availableChoices(state);
  const picked = evolutionChoices(state);
  while (picked.length < LEVELING.choices && pool.length > 0) {
    const index = Math.floor(nextRandom(state) * pool.length);
    picked.push(...pool.splice(index, 1));
  }
  const spare: Choice[] = [
    { kind: 'heal', amount: LEVELING.heal },
    { kind: 'gold', amount: LEVELING.gold },
  ];
  return [...picked, ...spare.slice(0, LEVELING.choices - picked.length)];
}

/** 경험치가 찼으면 레벨을 하나 올리고 선택을 기다린다. 남은 경험치는 다음 선택 뒤에 다시 본다. */
export function checkLevelUp(state: GameState): void {
  const { player } = state;
  if (player.xp < player.xpNeed) return;
  player.xp -= player.xpNeed;
  player.level += 1;
  player.xpNeed = xpToNext(player.level);
  state.status = 'choosing';
  state.choices = rollChoices(state);
  state.events.push({ type: 'levelup', level: player.level });
}

/** 최대 체력이 늘면 늘어난 만큼 체력도 찬다. */
function refreshMods(state: GameState): void {
  const { player } = state;
  const before = state.mods.maxHp;
  state.mods = computeMods(state.config, state.passives);
  const gained = state.mods.maxHp - before;
  player.maxHp += gained;
  player.hp += Math.max(0, gained);
}

/** 레벨업 카드와 도장 상자가 함께 쓴다. */
export function applyChoice(state: GameState, choice: Choice): void {
  const { player } = state;
  if (choice.kind === 'heal') player.hp = Math.min(player.maxHp, player.hp + choice.amount);
  if (choice.kind === 'gold') state.stats.bonusGold += choice.amount;
  if (choice.kind === 'weapon') {
    const slot = state.weapons.find((weapon) => weapon.id === choice.id);
    if (slot) slot.level = choice.level;
    else state.weapons.push(newWeapon(choice.id));
  }
  if (choice.kind === 'evolve') {
    const slot = state.weapons.find((weapon) => weapon.id === choice.id);
    if (slot) Object.assign(slot, { evolution: choice.branch, cooldown: 0, memory: {} });
  }
  if (choice.kind === 'passive') {
    const slot = state.passives.find((passive) => passive.id === choice.id);
    if (slot) slot.level = choice.level;
    else state.passives.push({ id: choice.id, level: choice.level });
    refreshMods(state);
  }
}

/** 범위를 벗어난 번호나 고르는 중이 아닐 때의 입력은 무시한다. */
export function choose(state: GameState, index: number): void {
  const choice = state.choices?.[index];
  if (state.status !== 'choosing' || !choice) return;
  state.events = [];
  applyChoice(state, choice);
  state.choices = null;
  state.status = 'running';
  checkLevelUp(state);
}

export function reroll(state: GameState): void {
  if (state.status !== 'choosing' || state.player.rerolls <= 0) return;
  state.events = [];
  state.player.rerolls -= 1;
  state.choices = rollChoices(state);
}

/** 판이 끝났을 때 받는 골드 */
export function earnedGold(state: Readonly<GameState>): number {
  const kills = state.stats.kills / GOLD.killsPerGold;
  const minutes = Math.floor(state.time / SECONDS_PER_MINUTE) * GOLD.perMinute;
  return Math.floor((kills + minutes + state.stats.bonusGold) * (1 + state.mods.gold));
}
