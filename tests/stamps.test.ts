/** 도장 12개: 조건이 찬 순간 한 번 찍힌다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK } from '../src/data/rules.ts';
import { stageData } from '../src/data/stages/index.ts';
import { STAMPS, stampData } from '../src/data/stamps.ts';
import { spawnEnemy, addHazard } from '../src/sim/entities.ts';
import { choose, step } from '../src/sim/index.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import type { GameEvent, GameState, StageId, StampId, WeaponId } from '../src/sim/types.ts';
import { STILL, emptyRun, hold, lasso, only, waitFor } from './helpers.ts';

const stamped = (events: readonly GameEvent[]) => only(events, 'stamp').map((event) => event.stamp);

/** 고리 안에 멈춘 적 count마리를 놓고 닫는다. */
function loopOver(state: GameState, count: number): GameEvent[] {
  for (let index = 0; index < count; index += 1) {
    const enemy = spawnEnemy(state, 'dust', (index % 7) * 10 - 30, Math.floor(index / 7) * 10 - 20);
    enemy.stun = Infinity;
  }
  return lasso(state, { x: 0, y: 0 });
}

function quiet(config: Parameters<typeof emptyRun>[0] = {}): GameState {
  const state = emptyRun(config);
  state.player.invulnerable = Infinity;
  return state;
}

test('도장은 18개이고 저마다 다르다', () => {
  assert.equal(STAMPS.length, 18);
  assert.equal(new Set(STAMPS.map((stamp) => stamp.id)).size, 18);
});

test('올가미 도장: 처음 지우기 · 한 번에 많이 · 더 많이', () => {
  assert.deepEqual(stamped(loopOver(quiet(), 0)), []);
  assert.deepEqual(stamped(loopOver(quiet(), 1)), ['firstLoop']);
  const big = stampData('bigLoop').goal;
  assert.deepEqual(stamped(loopOver(quiet(), big - 1)), ['firstLoop']);
  assert.deepEqual(stamped(loopOver(quiet(), big)), ['firstLoop', 'bigLoop']);
  assert.deepEqual(stamped(loopOver(quiet(), stampData('hugeLoop').goal)), [
    'firstLoop',
    'bigLoop',
    'hugeLoop',
  ]);
});

test('백 번 긋기는 한 판의 올가미 수다', () => {
  const state = quiet();
  state.stats.loops = stampData('hundredLoops').goal - 2;
  assert.deepEqual(stamped(loopOver(state, 0)), []);
  assert.deepEqual(stamped(loopOver(state, 0)), ['hundredLoops']);
});

test('이 판에서 한 번, 이미 가진 도장은 다시 찍지 않는다', () => {
  const state = quiet();
  assert.deepEqual(stamped(loopOver(state, 1)), ['firstLoop']);
  state.trail.cooldown = 0;
  assert.deepEqual(stamped(loopOver(state, 1)), []);
  assert.deepEqual(state.stats.stamps, ['firstLoop']);
  const had = quiet({ stamps: ['firstLoop'] });
  assert.deepEqual(stamped(loopOver(had, 1)), []);
  assert.deepEqual(had.stats.stamps, []);
});

test('완성형 도장은 고르는 순간 찍힌다', () => {
  const ids: WeaponId[] = ['pencil', 'ruler', 'compass', 'tack'];
  assert.equal(ids.length, stampData('fourEvolved').goal);
  const state = quiet();
  state.weapons = ids.map((id) => ({ ...newWeapon(id), level: 5 }));
  const got = ids.map((id) => {
    state.status = 'choosing';
    state.choices = [{ kind: 'evolve', id, branch: 'A' }];
    choose(state, 0);
    return stamped(state.events);
  });
  assert.deepEqual(got, [['evolved'], [], [], ['fourEvolved']]);
});

test('감싸기 도장 넷은 실제로 감싸야 찍힌다', () => {
  for (const [boss, stamp] of [
    ['crumple', 'unfold'],
    ['shredder', 'jam'],
    ['metronome', 'halt'],
  ] as const) {
    const state = quiet();
    const enemy = spawnEnemy(state, boss, 300, 0);
    waitFor(state, () => enemy.wrap?.open === true);
    assert.ok(stamped(lasso(state, enemy)).includes(stamp), stamp);
  }
  const state = quiet();
  spawnEnemy(state, 'spill', 900, 0);
  addHazard(state, {
    owner: 'spill',
    attack: 'puddle',
    x: 0,
    y: 0,
    shape: { type: 'circle', radius: 40 },
    damage: 1,
    life: 10,
  });
  assert.ok(stamped(lasso(state, { x: 0, y: 0 })).includes('wipe'));
});

test('무결점: 맞지 않고 버틴 시간이며 맞으면 다시 센다', () => {
  const goal = stampData('untouched').goal;
  const state = emptyRun();
  state.stats.unhurt = goal - 1;
  addHazard(state, {
    owner: 'pin',
    x: 0,
    y: 0,
    shape: { type: 'circle', radius: 5 },
    damage: 1,
    life: 1,
    isBullet: true,
  });
  hold(state, STILL, 1);
  assert.equal(state.stats.unhurt, 0);
  state.stats.unhurt = goal - 1;
  assert.deepEqual(stamped(hold(state, STILL, Math.ceil(1 / TICK) - 2)), []);
  assert.deepEqual(stamped(hold(state, STILL, 4)), ['untouched']);
});

/** 최종 보스를 쓰러뜨리는 틱 */
function win(tier: number, stage: StageId = 'grid'): { state: GameState; got: StampId[] } {
  const state = quiet({ tier, stage });
  const boss = spawnEnemy(state, stageData(stage).finalBoss, 500, 0);
  boss.hp = 0;
  step(state, STILL);
  return { state, got: stamped(state.events) };
}

test('승리와 덧칠 3은 이긴 틱에 end와 함께 찍힌다', () => {
  const plain = win(0);
  assert.equal(plain.state.status, 'won');
  assert.equal(only(plain.state.events, 'end').length, 1);
  assert.deepEqual(plain.got, ['won']);
  const goal = stampData('thirdCoat').goal;
  assert.deepEqual(win(goal - 1).got, ['won']);
  assert.deepEqual(win(goal).got, ['won', 'thirdCoat']);
});

test('지면 승리 도장이 없다', () => {
  const state = emptyRun({ tier: 5 });
  state.player.hp = 1;
  addHazard(state, {
    owner: 'pin',
    x: 0,
    y: 0,
    shape: { type: 'circle', radius: 5 },
    damage: 50,
    life: 1,
    isBullet: true,
  });
  hold(state, STILL, 1);
  assert.equal(state.status, 'dead');
  assert.deepEqual(state.stats.stamps, []);
});

test('연주 끝은 오선지에서 이겨야 찍히고, 승리와 덧칠 3은 어느 지면에서나 찍힌다', () => {
  assert.deepEqual(win(0, 'staff').got, ['won', 'finale']);
  assert.deepEqual(win(stampData('thirdCoat').goal, 'staff').got, ['won', 'finale', 'thirdCoat']);
  assert.ok(!win(0).got.includes('finale'));
});

test('탈고는 원고지에서 이겨야 찍힌다', () => {
  assert.deepEqual(win(0, 'manuscript').got, ['won', 'proofed']);
  assert.ok(!win(0, 'staff').got.includes('proofed'));
});

test('마개: 원을 그리는 빨간 펜의 뚜껑을 닫은 판에 찍힌다', () => {
  const state = quiet({ stage: 'manuscript' });
  state.stats.wraps.cap = 1;
  step(state, STILL);
  assert.deepEqual(stamped(state.events), ['cap']);
});
