/** 이번 판의 낙서: 무엇을 적는가, 저장이 얼마나 커지는가, 낙서 없는 저장. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { DOODLE } from '../src/data/rules.ts';
import { loopPoints, recordLoop } from '../src/sim/doodle.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { closestOnSegment, distance } from '../src/sim/geometry.ts';
import type { Point } from '../src/sim/types.ts';
import { DOWN, emptyRun, hold, LEFT, lasso, newRun, RIGHT, STILL, UP } from './helpers.ts';

const square = (size: number, x = 0, y = 0): Point[] => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
];

const corners = (path: readonly number[]): Point[] =>
  Array.from({ length: path.length / 2 }, (_, index) => ({
    x: path[index * 2],
    y: path[index * 2 + 1],
  }));

/** 점에서 적어 둔 길까지의 거리 */
const offRoad = (point: Point, path: readonly number[]): number =>
  Math.min(
    ...corners(path)
      .slice(1)
      .map((to, index) => distance(point, closestOnSegment(point, corners(path)[index], to))),
  );

test('곧은 길은 합치고 꺾인 자리는 남긴다. 네모로 걸으면 적은 길이 걸은 길과 같다', () => {
  const state = emptyRun();
  const walked: Point[] = [];
  for (const way of [RIGHT, DOWN, LEFT, UP]) {
    for (let tick = 0; tick < 5 * 60; tick += 1) {
      hold(state, way, 1);
      walked.push({ x: state.player.x, y: state.player.y });
    }
  }
  const { path } = state.doodle;
  assert.ok(path.every(Number.isInteger));
  assert.ok(path.length / 2 <= 16, String(path.length / 2));
  // 0.25초 사이의 걸음만큼만 모서리가 깎인다.
  const step = distance(walked[0], walked[1]) * 60 * DOODLE.every;
  for (const point of walked) assert.ok(offRoad(point, path) <= step / 2 + DOODLE.straight);
});

test('길의 점이 상한을 넘으면 성기게 줄이고 처음과 끝은 남긴다', () => {
  const state = emptyRun();
  for (let index = 1; index <= DOODLE.path; index += 1) {
    state.doodle.path.push(index * 40, index % 2 === 0 ? 0 : 40);
  }
  const end = state.doodle.path.slice(-2);
  hold(state, RIGHT, 60);
  const { path } = state.doodle;
  assert.ok(path.length <= DOODLE.path * 2, String(path.length));
  assert.deepEqual(path.slice(0, 2), [0, 0]);
  assert.ok(offRoad({ x: end[0], y: end[1] }, path) <= 100);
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

test('끝까지 간 판의 낙서도 저장을 60KB 넘게 키우지 않는다', () => {
  const state = newRun();
  const before = encodeRun('id', 'owner', state).length;
  // 길의 점이 상한까지 차고, 가장 큰 고리를 150개 그린 가장 나쁜 경우
  for (let index = 0; index < DOODLE.path; index += 1) {
    state.doodle.path.push(-160_000 + index * 100, -160_000 + (index % 2) * 100);
  }
  for (let index = 0; index < DOODLE.tail; index += 1) state.doodle.merged.push(160_000, -160_000);
  for (let index = 0; index < 200; index += 1) {
    recordLoop(state, square(400, -150_000 + index * 2000, 150_000));
  }
  for (let index = 0; index < 3; index += 1) state.doodle.bosses.push(160_000, -160_000);
  const grown = encodeRun('id', 'owner', state).length - before;
  assert.ok(grown < 60 * 1024, String(grown));
});

test('낙서가 없는 저장은 빈 낙서로 잇고, 그때부터 적는다', () => {
  const state = newRun();
  hold(state, RIGHT, 120);
  const saved = JSON.parse(encodeRun('id', 'owner', state));
  delete saved.state.doodle;
  const resumed = decodeRun(JSON.stringify(saved))?.state;
  assert.ok(resumed);
  assert.deepEqual(resumed.doodle, { path: [], merged: [], loops: [], bosses: [] });
  hold(resumed, RIGHT, 70);
  const { length } = resumed.doodle.path;
  assert.ok(length >= 2 && length <= 4, String(length));
});
