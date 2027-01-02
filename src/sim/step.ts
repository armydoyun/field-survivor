/** 한 틱. 시스템을 부르는 순서가 여기에 있다. */
import { TICK } from '../data/rules.ts';
import { createContext } from './context.ts';
import { recordPath } from './doodle.ts';
import { buildGrid } from './grid.ts';
import { habitOf } from './habits/index.ts';
import { updateChallenges } from './systems/challenge.ts';
import { clearDead } from './systems/deaths.ts';
import { runEvents } from './systems/director.ts';
import { updateBoxes } from './systems/doodle-box.ts';
import { updateEchoes } from './systems/echo.ts';
import { updateEnemies } from './systems/enemies.ts';
import { forewarn } from './systems/forewarn.ts';
import { updateHazards } from './systems/hazards.ts';
import { movePlayer } from './systems/movement.ts';
import { collectPickups } from './systems/pickups.ts';
import { stepPractice } from './systems/practice.ts';
import { checkLevelUp } from './systems/progression.ts';
import { updateShots, updateZones } from './systems/projectiles.ts';
import { spawnWave } from './systems/spawn.ts';
import { checkStamps } from './systems/stamps.ts';
import { updateTrail } from './systems/trail.ts';
import { updateWeapons } from './systems/weapons.ts';
import type { GameState, Input } from './types.ts';

/** 정확히 한 틱(1/60초). 순서는 ARCHITECTURE.md 5절의 계약이다. */
export function step(state: GameState, input: Input): void {
  state.events = [];
  if (state.status !== 'running') return;
  state.time += TICK;
  if (state.practice) {
    stepPractice(state, input);
    return;
  }

  movePlayer(state, input);
  recordPath(state);
  // 이 틱에 닫히는 고리의 덧그리기가 바로 줄지 않게 선보다 먼저 본다.
  updateEchoes(state);
  updateTrail(state);

  const before = createContext(state, buildGrid(state.enemies));
  spawnWave(before);
  forewarn(before);
  runEvents(before);
  updateChallenges(before);
  updateBoxes(before);
  updateEnemies(before);

  // 적이 움직였으므로 무기가 쓸 공간 해시를 다시 만든다.
  const after = createContext(state, buildGrid(state.enemies));
  updateWeapons(after);
  updateShots(after);
  updateZones(after);
  habitOf(state.config.characterId).tick?.(after);
  updateHazards(state);
  clearDead(after);
  // 이긴 틱에도 승리 도장이 찍혀야 하므로 아래의 return보다 먼저다.
  checkStamps(state);

  // 같은 틱에 죽었으면 그 틱의 경험치로 되살아나지 않는다.
  if (state.status !== 'running') return;
  collectPickups(state);
  checkLevelUp(state);
}
