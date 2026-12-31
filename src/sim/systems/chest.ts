/** 도장 상자를 연다. */
import { passiveData } from '../../data/passives.ts';
import { CHEST, LEVELING } from '../../data/rules.ts';
import { weaponData } from '../../data/weapons.ts';
import { nextRandom } from '../rng.ts';
import type { Choice, GameState } from '../types.ts';
import { applyChoice } from './progression.ts';

/** 가진 것 가운데 아직 오를 수 있는 것. 완성형은 골라야 하므로 상자가 정하지 않는다. */
function upgrades(state: GameState): Choice[] {
  const weapons = state.weapons
    .filter((slot) => slot.level < weaponData(slot.id).levels.length)
    .map(({ id, level }): Choice => ({ kind: 'weapon', id, level: level + 1 }));
  const passives = state.passives
    .filter((slot) => slot.level < passiveData(slot.id).maxLevel)
    .map(({ id, level }): Choice => ({ kind: 'passive', id, level: level + 1 }));
  return [...weapons, ...passives];
}

function rollCount(state: GameState): number {
  let roll = nextRandom(state) * CHEST.odds.reduce((sum: number, odds) => sum + odds, 0);
  const index = CHEST.odds.findIndex((odds) => {
    roll -= odds;
    return roll < 0;
  });
  return index + 1;
}

/** 도장 상자: 1 ~ 3개를 바로 올리고 게임은 멈추지 않는다. 올릴 것이 없으면 골드 */
export function openChest(state: GameState): void {
  const gains: Choice[] = [];
  for (let left = rollCount(state); left > 0; left -= 1) {
    const options = upgrades(state);
    if (options.length === 0) break;
    const choice = options[Math.floor(nextRandom(state) * options.length)];
    applyChoice(state, choice);
    gains.push(choice);
  }
  if (gains.length === 0) {
    const gold: Choice = { kind: 'gold', amount: LEVELING.gold };
    applyChoice(state, gold);
    gains.push(gold);
  }
  state.events.push({ type: 'chest', gains });
}
