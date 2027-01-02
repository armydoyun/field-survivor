/** 큰 고리의 보상: 밀쳐 내기와 바닥의 것 끌어오기. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOOP, PICKUP } from '../src/data/rules.ts';
import { addPickup } from '../src/sim/drops.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { closeLoop } from '../src/sim/systems/lasso.ts';
import type { Point } from '../src/sim/types.ts';
import { emptyRun, only } from './helpers.ts';

const SQUARE: Point[] = [
  { x: 220, y: -80 },
  { x: 380, y: -80 },
  { x: 380, y: 80 },
  { x: 220, y: 80 },
];

/** 고리 안에 kills마리, 밖에 살아남는 적과 보스를 두고 닫는다. */
function close(kills: number) {
  const state = emptyRun();
  for (let index = 0; index < kills; index += 1) spawnEnemy(state, 'dust', 300, 0);
  const beside = spawnEnemy(state, 'dust', 440, 0);
  const far = spawnEnemy(state, 'dust', 380 + LOOP.shove.reach + 60, 0);
  const boss = spawnEnemy(state, 'crumple', 300, 150);
  const xp = addPickup(state, 'xp', -600, 0, 1);
  closeLoop(state, SQUARE);
  return { state, beside, far, boss, xp };
}

test('적게 지우면 아무도 밀리지 않는다', () => {
  const { state, beside, xp } = close(LOOP.bigKills - 1);
  assert.equal(beside.push.x, 0);
  assert.equal(only(state.events, 'shove').length, 0);
  assert.equal(xp.pull, 0);
});

test('많이 지우면 둘레의 남은 적을 바깥으로 밀고, 먼 적과 보스는 그대로다', () => {
  const { state, beside, far, boss, xp } = close(LOOP.bigKills);
  assert.ok(beside.push.x > 0);
  assert.deepEqual([far.push.x, boss.push.x, boss.push.y], [0, 0, 0]);
  assert.equal(only(state.events, 'shove').length, 1);
  assert.equal(xp.pull, 0);
});

test('더 많이 지우면 바닥의 경험치를 모두 끌어온다', () => {
  assert.equal(close(LOOP.hugeKills).xp.pull, PICKUP.pullSpeed);
});
