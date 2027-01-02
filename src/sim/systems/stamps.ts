/** 도장 판정: 조건이 찬 순간에 stats.stamps에 적고 알린다. 골드는 판이 끝날 때 app이 준다. */
import { stageData } from '../../data/stages/index.ts';
import { STAMPS } from '../../data/stamps.ts';
import type { GameState, StageId, StampId } from '../types.ts';

const evolved = (state: GameState) => state.weapons.filter((slot) => slot.evolution).length;
const wonAt = (state: GameState) => (state.status === 'won' ? state.config.tier : null);
const wonOn = (state: GameState, stage: StageId) =>
  state.config.stage === stage && wonAt(state) !== null ? 1 : 0;

/** 도장마다 지금까지 이룬 수. data/stamps.ts의 goal에 닿으면 찍는다. */
const PROGRESS: Record<StampId, (state: GameState) => number> = {
  firstLoop: (state) => Math.min(1, state.stats.loopBest),
  bigLoop: (state) => state.stats.loopBest,
  hugeLoop: (state) => state.stats.loopBest,
  hundredLoops: (state) => state.stats.loops,
  evolved,
  fourEvolved: evolved,
  unfold: (state) => state.stats.wraps.unfold ?? 0,
  wipe: (state) => state.stats.wraps.wipe ?? 0,
  jam: (state) => state.stats.wraps.jam ?? 0,
  halt: (state) => state.stats.wraps.halt ?? 0,
  untouched: (state) => state.stats.unhurt,
  won: (state) => (wonAt(state) === null ? 0 : 1),
  finale: (state) => wonOn(state, 'staff'),
  thirdCoat: (state) => wonAt(state) ?? 0,
  crumbs: (state) => state.stats.rubbed,
  stuck: (state) => state.stats.stuckBest,
  cap: (state) => state.stats.wraps.cap ?? 0,
  proofed: (state) => wonOn(state, 'manuscript'),
};

export function checkStamps(state: GameState): void {
  // 아직 공개하지 않은 지면에서는 도장을 찍지 않는다.
  if (state.practice || stageData(state.config.stage).hidden) return;
  for (const { id, goal } of STAMPS) {
    if (state.config.stamps.includes(id) || state.stats.stamps.includes(id)) continue;
    if (PROGRESS[id](state) < goal) continue;
    state.stats.stamps.push(id);
    state.events.push({ type: 'stamp', stamp: id });
  }
}
