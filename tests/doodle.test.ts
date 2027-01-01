/** 이번 판의 낙서: 무엇을 적는가, 저장이 얼마나 커지는가, 낙서 없는 저장. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { DOODLE } from '../src/data/rules.ts';
import { loopPoints, recordLoop } from '../src/sim/doodle.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import type { Point } from '../src/sim/types.ts';
import { emptyRun, hold, lasso, newRun, RIGHT, STILL } from './helpers.ts';

const square = (size: number, x = 0, y = 0): Point[] => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
];

test('1초에 한 점씩 정수로 길을 적는다', () => {
  const state = emptyRun();
  hold(state, RIGHT, 5 * 60 + 5);
  const { path } = state.doodle;
  assert.equal(path.length, 2 * 6);
  assert.ok(path.every(Number.isInteger));
  assert.ok(path[10] > path[8]);
});

test('적을 지운 고리만 12점으로 적는다', () => {
  const empty = emptyRun();
  lasso(empty, { x: 0, y: 0 });
  assert.equal(empty.doodle.loops.length, 0);
  const state = emptyRun();
  spawnEnemy(state, 'dust', 0, 0).speed = 0;
  lasso(state, { x: 0, y: 0 });
  assert.equal(state.doodle.loops.length, 1);
  assert.equal(loopPoints(state.doodle.loops[0]).length, DOODLE.loopPoints);
});

test('고리가 넘치면 가장 작은 것부터 버린다', () => {
  const state = emptyRun();
  recordLoop(state, square(40));
  for (let index = 0; index < DOODLE.loops; index += 1) recordLoop(state, square(100 + index));
  assert.equal(state.doodle.loops.length, DOODLE.loops);
  const widths = state.doodle.loops.map((loop) => {
    const xs = loopPoints(loop).map((point) => point.x);
    return Math.max(...xs) - Math.min(...xs);
  });
  assert.ok(Math.min(...widths) >= 99);
});

test('보스를 잡은 자리를 적는다', () => {
  const state = emptyRun();
  const boss = spawnEnemy(state, 'crumple', 300, -40);
  boss.hp = 0;
  boss.killer = 'loop';
  hold(state, STILL, 1);
  assert.equal(state.doodle.bosses.length, 2);
});

test('끝까지 간 판의 낙서도 저장을 30KB 넘게 키우지 않는다', () => {
  const state = newRun();
  const before = encodeRun('id', 'owner', state).length;
  // 15분 동안 한쪽으로만 가고, 가장 큰 고리를 150개 그린 가장 나쁜 경우
  for (let second = 0; second <= 900; second += 1) {
    state.doodle.path.push(second * 180, -second * 180);
  }
  for (let index = 0; index < 200; index += 1) {
    recordLoop(state, square(400, -150_000 + index * 2000, 150_000));
  }
  for (let index = 0; index < 3; index += 1) state.doodle.bosses.push(160_000, -160_000);
  const grown = encodeRun('id', 'owner', state).length - before;
  assert.ok(grown < 30 * 1024, String(grown));
});

test('낙서가 없는 저장은 빈 낙서로 잇고, 그때부터 적는다', () => {
  const state = newRun();
  hold(state, RIGHT, 120);
  const saved = JSON.parse(encodeRun('id', 'owner', state));
  delete saved.state.doodle;
  const resumed = decodeRun(JSON.stringify(saved))?.state;
  assert.ok(resumed);
  assert.deepEqual(resumed.doodle, { path: [], loops: [], bosses: [] });
  hold(resumed, RIGHT, 70);
  const { length } = resumed.doodle.path;
  assert.ok(length >= 2 && length <= 4, String(length));
});
