/** 레벨업과 고른 것 적용, 새로고침. */
import { newWeapon, xpToNext } from '../create-run.ts';
import { loopLength } from '../loop-stats.ts';
import { computeMods } from '../mods.ts';
import type { Choice, GameState } from '../types.ts';
import { rollChoices } from './choices.ts';
import { checkStamps } from './stamps.ts';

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
  if (choice.kind === 'lasso') {
    state.lasso = { level: choice.level, form: choice.form };
    state.trail.maxLength = loopLength(state.mods, state.lasso);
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
  // 완성형은 여기서 골라지므로 다음 틱을 기다리지 않는다.
  checkStamps(state);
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
