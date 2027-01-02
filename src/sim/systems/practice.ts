/** 연습장: 네 걸음의 장면을 차리고 통과를 본다. 다치지 않고 웨이브 · 사건 · 도장이 없다. */
import { PRACTICE } from '../../data/stages/practice.ts';
import { BOX } from '../../data/events.ts';
import { createContext } from '../context.ts';
import { createRun } from '../create-run.ts';
import { recordPath } from '../doodle.ts';
import { addPickup } from '../drops.ts';
import { spawnEnemy } from '../entities.ts';
import { distance } from '../geometry.ts';
import { buildGrid } from '../grid.ts';
import type { GameState, Input, Point, PracticeStep } from '../types.ts';
import { clearDead } from './deaths.ts';
import { movePlayer } from './movement.ts';
import { collectPickups } from './pickups.ts';
import { checkLevelUp } from './progression.ts';
import { updateTrail } from './trail.ts';

const SPOTS: Record<PracticeStep, Point> = {
  move: PRACTICE.goal,
  wrap: PRACTICE.dust,
  box: PRACTICE.box,
  grow: PRACTICE.stars,
  done: { x: 0, y: 0 },
};

const NEXT: Record<PracticeStep, PracticeStep> = {
  move: 'wrap',
  wrap: 'box',
  box: 'grow',
  grow: 'done',
  done: 'done',
};

/** 그 걸음에 놓을 것 */
function furnish(state: GameState, step: PracticeStep, at: Point): void {
  if (step === 'wrap') {
    for (const spot of PRACTICE.dust.spots) {
      spawnEnemy(state, 'dust', at.x + spot.x, at.y + spot.y);
    }
  }
  if (step === 'box') {
    state.boxes.push({ id: state.nextId, x: at.x, y: at.y, left: BOX.life });
    state.nextId += 1;
  }
  if (step === 'grow') {
    const { spots, value } = PRACTICE.stars;
    for (const spot of spots) addPickup(state, 'star', at.x + spot.x, at.y + spot.y, value);
  }
}

function enter(state: GameState, step: PracticeStep): void {
  const { player } = state;
  const at = { x: player.x + SPOTS[step].x, y: player.y + SPOTS[step].y };
  state.practice = { step, x: at.x, y: at.y, since: state.time };
  // 앞 걸음에서 남은 것은 치우고, 경험치는 마지막 걸음의 별만 센다.
  state.pickups = [];
  player.xp = 0;
  furnish(state, step, at);
}

/** 연습장의 새 판. 사무원 하나로, 강화 없이 한다. */
export function createPractice(): GameState {
  const state = createRun({ seed: PRACTICE.seed, characterId: 'clerk', meta: {} });
  state.enemies = [];
  enter(state, 'move');
  return state;
}

/** 목표를 두고 멀리 갔으면 목표를 내 점 가까이로 옮긴다. */
function reel(state: GameState): void {
  const { player, practice } = state;
  if (!practice) return;
  const gap = distance(player, practice);
  if (gap <= PRACTICE.leash) return;
  const pull = 1 - PRACTICE.near / gap;
  const shift = { x: (player.x - practice.x) * pull, y: (player.y - practice.y) * pull };
  for (const item of [practice, ...state.enemies, ...state.boxes, ...state.pickups]) {
    item.x += shift.x;
    item.y += shift.y;
  }
  for (const item of [...state.enemies, ...state.pickups]) {
    item.px = item.x;
    item.py = item.y;
  }
}

function passed(state: GameState): boolean {
  const { practice, player } = state;
  if (!practice) return false;
  if (practice.step === 'move') return distance(player, practice) <= PRACTICE.goal.reach;
  if (practice.step === 'wrap') return state.enemies.length === 0;
  if (practice.step === 'box') return state.boxes.length === 0;
  // 카드를 고르면 판이 다시 돌아 여기에 온다.
  return practice.step === 'grow' && player.level > 1;
}

/** step이 연습장의 판에서 대신 부르는 한 틱 */
export function stepPractice(state: GameState, input: Input): void {
  movePlayer(state, input);
  recordPath(state);
  updateTrail(state);
  clearDead(createContext(state, buildGrid(state.enemies)));
  collectPickups(state);
  if (state.practice?.step === 'grow') checkLevelUp(state);
  if (state.status !== 'running') return;
  if (state.practice && passed(state)) enter(state, NEXT[state.practice.step]);
  else reel(state);
}
