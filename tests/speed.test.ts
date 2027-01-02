/** 가장 붐비는 순간에도 한 틱의 계산이 한 프레임을 넘보지 않는다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPAWN } from '../src/data/rules.ts';
import { stageData } from '../src/data/stages/index.ts';
import { shoot, spawnEnemy } from '../src/sim/entities.ts';
import { step } from '../src/sim/index.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import type { EnemyId, GameState, StageId } from '../src/sim/types.ts';
import { DOWN, LEFT, RIGHT, UP, newRun } from './helpers.ts';

const IDS: Record<StageId, readonly EnemyId[]> = {
  grid: ['dust', 'dust', 'dust', 'bug', 'clip', 'blot', 'pin', 'smudge'],
  staff: ['dust', 'note', 'pair', 'pair', 'bug', 'pair', 'pair', 'staccato'],
  manuscript: ['dust', 'paren', 'ellipsis', 'bug', 'bang', 'cursive', 'blot', 'ellipsis'],
};
const SHOTS = 400;
/** 한 프레임은 16.7ms. 느린 노트북과 그리는 시간을 생각해 이만큼만 쓴다(ARCHITECTURE.md 6절). */
const BUDGET = 4;

/** 짝을 찾는 셈까지 들게 한다. */
function matePairs(state: GameState): void {
  const heads = state.enemies.filter(({ type }) => type === 'pair');
  heads.forEach((head, index) => {
    const isLeft = index % 2 === 0;
    head.mate = heads[isLeft ? index + 1 : index - 1].id;
    head.memory.side = isLeft ? -1 : 1;
  });
}

/** 사건이 겹쳐 가장 많을 때의 적과 발사체. 선을 밟는 적까지 보는 풀도 함께 든다. */
function crowd(stage: StageId): GameState {
  const state = newRun({ stage });
  state.time = 800;
  state.director.nextEvent = stageData(stage).events.length;
  state.player.xpNeed = Infinity;
  state.weapons = (['compass', 'tack', 'marker', 'band'] as const).map((id) => ({
    ...newWeapon(id),
    level: 5,
    evolution: 'B',
  }));
  state.mods.inkSlow = 0.5;
  state.enemies = [];
  const ids = IDS[stage];
  for (let index = 0; index < SPAWN.eventCap; index += 1) {
    const [angle, reach] = [index * 2.4, 60 + 26 * Math.sqrt(index)];
    const at = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
    const enemy = spawnEnemy(state, ids[index % ids.length], at.x, at.y);
    enemy.hp = Infinity;
  }
  if (stage === 'staff') matePairs(state);
  return state;
}

function refill(state: GameState): void {
  for (let index = state.shots.length; index < SHOTS; index += 1) {
    const angle = index * 2.4;
    const at = { x: state.player.x, y: state.player.y };
    shoot(state, { weapon: 'pencil', ...at, angle, speed: 500, radius: 4, damage: 1, life: 1 });
  }
}

test('적이 상한까지 차고 발사체가 400개여도 한 틱은 4ms 안이다', () => {
  for (const stage of ['grid', 'staff'] as const) {
    const state = crowd(stage);
    const times: number[] = [];
    for (let tick = 0; tick < 240; tick += 1) {
      refill(state);
      state.player.invulnerable = 1;
      const start = performance.now();
      step(state, [RIGHT, DOWN, LEFT, UP][Math.floor(tick / 38) % 4]);
      times.push(performance.now() - start);
    }
    assert.ok(state.enemies.length >= SPAWN.eventCap);
    // 다른 시험이 함께 도는 컴퓨터에서도 흔들리지 않게 가운뎃값을 본다.
    const middle = times.sort((a, b) => a - b)[times.length / 2];
    assert.ok(middle < BUDGET, `${stage} 한 틱 ${middle.toFixed(2)}ms`);
  }
});
