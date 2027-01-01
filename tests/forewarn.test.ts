/** 예고와 보스의 등장: 2초 전의 자리, 내 점을 따라옴, 그려지는 동안은 서로 닿지 않음. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { screenDue } from '../src/app/screen-wait.ts';
import { BOSS_ENTRANCE, BOSS_EXIT, FOREWARN } from '../src/data/events.ts';
import { TICK, VIEW } from '../src/data/rules.ts';
import { STAGES } from '../src/data/stages/index.ts';
import { createRun, isEntering } from '../src/sim/index.ts';
import type { Enemy, GameState, StageId } from '../src/sim/types.ts';
import { RIGHT, STILL, emptyRun, hold, lasso, newRun, only } from './helpers.ts';

const seconds = (value: number) => Math.round(value / TICK);

/** index번 사건의 예고 직전에 선 빈 판 */
function before(stage: StageId, type: string): { state: GameState; index: number; at: number } {
  const { events } = STAGES.find((item) => item.id === stage)!;
  const index = events.findIndex((event) => event.type === type);
  const { at } = events[index];
  const state = emptyRun({ stage });
  state.player.invulnerable = Infinity;
  state.time = at - FOREWARN.lead - TICK * 2;
  state.director.nextEvent = index;
  state.director.nextWarn = index;
  return { state, index, at };
}

test('포위 · 떼 · 줄지어 오기 · 보스는 2초 전에 한 번 예고하고, 정예는 예고하지 않는다', () => {
  for (const { id, events } of STAGES) {
    const state = emptyRun({ stage: id });
    state.player.invulnerable = Infinity;
    const heard: string[] = [];
    for (const [index, event] of events.entries()) {
      // 그 사건의 예고 직전으로 건너뛴다. 이미 지나간 것은 다시 알리지 않는다.
      state.time = Math.max(state.time, event.at - FOREWARN.lead - TICK * 2);
      state.director.nextEvent = index;
      heard.push(...only(hold(state, STILL, 3), 'forewarn').map((item) => item.kind));
    }
    const expected = events
      .filter((event) => ['ring', 'swarm', 'march', 'boss'].includes(event.type))
      .map((event) => event.type);
    assert.deepEqual(heard, expected, id);
  }
});

test('예고한 자리는 일어나는 순간의 플레이어 둘레다', () => {
  for (const [stage, type] of [
    ['grid', 'ring'],
    ['grid', 'swarm'],
    ['staff', 'march'],
    ['grid', 'boss'],
  ] as const) {
    const { state, at } = before(stage, type);
    hold(state, STILL, 3);
    const [plan] = state.director.plans;
    assert.equal(state.enemies.length, 0, type);
    const spots = plan.clusters.flat();
    const rng = state.rng;
    // 예고 뒤에 걸어가도 같은 상대 자리에 나온다.
    while (state.director.plans.length > 0 && state.time < at + 1) hold(state, RIGHT, 1);
    assert.equal(state.rng, rng, '일어날 때는 더 뽑지 않는다');
    assert.equal(state.director.plans.length, 0, type);
    assert.equal(state.enemies.length, spots.length, type);
    const { player } = state;
    for (const spot of spots) {
      // 나온 틱에 이미 한 걸음 갔으므로 직전 위치(px, py)가 나온 자리다.
      const near = state.enemies.some(
        (enemy) => Math.hypot(enemy.px - player.x - spot.x, enemy.py - player.y - spot.y) < 1,
      );
      assert.ok(near, `${type} ${spot.x} ${spot.y}`);
    }
  }
});

test('보스는 화면 안에 나타나 그려지는 동안 움직이지도 다치지도 다치게 하지도 않는다', () => {
  const { state, at } = before('grid', 'boss');
  while (state.time < at) hold(state, STILL, 1);
  const [boss] = state.enemies;
  assert.ok(isEntering(boss));
  assert.ok(Math.abs(boss.x) < VIEW.width / 2 && Math.abs(boss.y) < VIEW.height / 2);
  const where = { x: boss.x, y: boss.y, hp: boss.hp };
  // 몸 위에 서서 둘러싸고, 무기를 모두 들고 있어도 아무 일이 없다.
  state.weapons = [{ ...newRun().weapons[0], level: 5 }];
  state.player.invulnerable = 0;
  Object.assign(state.player, { x: boss.x, y: boss.y });
  const events = hold(state, STILL, seconds(BOSS_ENTRANCE.time) - 10);
  events.push(...lasso(state, boss, 90).filter((event) => event.type !== 'loop'));
  assert.deepEqual([boss.x, boss.y, boss.hp], [where.x, where.y, where.hp]);
  assert.equal(only(events, 'hurt').length, 0);
  assert.equal(only(events, 'hit').length, 0);
  assert.equal(state.shots.length, 0);
});

test('그려진 뒤에는 움직이고 닿으면 아프며, 시간이 지나면 등장 표시가 사라진다', () => {
  const { state, at } = before('grid', 'boss');
  while (state.time < at) hold(state, STILL, 1);
  const [boss] = state.enemies;
  const from = boss.x;
  hold(state, STILL, seconds(BOSS_ENTRANCE.time) + 2);
  assert.ok(!isEntering(boss));
  assert.notEqual(boss.x, from);
  state.player.invulnerable = 0;
  Object.assign(state.player, { x: boss.x, y: boss.y });
  assert.equal(only(hold(state, STILL, 1), 'hurt').length, 1);
  hold(state, STILL, seconds(BOSS_ENTRANCE.linger));
  assert.equal((boss as Enemy).entrance, undefined);
});

test('예고 중이거나 그려지는 중에 저장해도 그대로 이어진다', () => {
  const { state, at } = before('grid', 'boss');
  // 저장에는 무한대가 없다.
  state.director.debt = 0;
  state.player.invulnerable = 10;
  hold(state, STILL, 3);
  const reload = () => decodeRun(encodeRun('id', 'tab', state))?.state;
  assert.deepEqual(reload()?.director, state.director);
  while (state.time < at + 0.5) hold(state, STILL, 1);
  assert.equal(reload()?.enemies[0].entrance, state.enemies[0].entrance);
  assert.equal(createRun({ seed: 1, characterId: 'clerk', meta: {} }).director.plans.length, 0);
});

test('마지막 보스가 지워진 뒤에 결과 화면이 뜬다', () => {
  assert.equal(screenDue('won', BOSS_EXIT.time - 0.1, false), null);
  assert.equal(screenDue('won', BOSS_EXIT.time, false), 'result');
  assert.equal(screenDue('dead', 0.7, false), 'result');
  assert.equal(screenDue('choosing', 0, false), 'choice');
  assert.equal(screenDue('choosing', 0.1, true), null);
});
