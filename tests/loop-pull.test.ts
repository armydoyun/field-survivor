/** 조여들기: 그은 고리 바깥의 가까운 적과 적 탄까지 지운다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LASSO } from '../src/data/lasso.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import { queueEcho, updateEchoes } from '../src/sim/systems/echo.ts';
import { closeLoop } from '../src/sim/systems/lasso.ts';
import type { FoeId, Point } from '../src/sim/types.ts';
import { emptyRun, hurt, only, target } from './helpers.ts';

const HALF = 80;
const PULL = LASSO.levels[0].pull;
/** 가운데가 (300, 0)인 네모 고리. 오른쪽 변은 x = 380 */
const SQUARE: Point[] = [
  { x: 220, y: -HALF },
  { x: 380, y: -HALF },
  { x: 380, y: HALF },
  { x: 220, y: HALF },
];
const EDGE = 380;

/** 오른쪽 변에서 몸의 가장자리까지 gap만큼 떨어진 자리 */
const beyond = (gap: number, type: FoeId = 'dust') => {
  const state = emptyRun();
  const enemy = spawnEnemy(state, type, 0, 0);
  enemy.x = EDGE + enemy.radius + gap;
  return { state, enemy };
};

test('바깥의 조이는 거리 안에 있는 적은 함께 지워지고, 그 밖의 적은 남는다', () => {
  for (const [gap, caught] of [
    [PULL - 1, true],
    [PULL + 1, false],
  ] as const) {
    const { state, enemy } = beyond(gap);
    closeLoop(state, SQUARE);
    assert.equal(enemy.hp <= 0, caught, `${gap}`);
    const [loop] = only(state.events, 'loop');
    assert.equal(loop.pull, PULL);
    assert.deepEqual(loop.pulled, caught ? [enemy.id] : []);
  }
});

test('보스는 끌리지 않는다', () => {
  const { state, enemy } = beyond(1, 'crumple');
  closeLoop(state, SQUARE);
  assert.ok(!hurt(enemy));
});

test('적 탄 지우기도 같은 거리만큼 넓어진다', () => {
  const state = emptyRun();
  const bullet = (x: number) =>
    addHazard(state, {
      owner: 'pin',
      x,
      y: 0,
      shape: { type: 'circle', radius: 4 },
      damage: 1,
      life: 1,
      isBullet: true,
    });
  bullet(EDGE + PULL - 1);
  const far = bullet(EDGE + PULL + 1);
  closeLoop(state, SQUARE);
  assert.deepEqual(state.hazards, [far]);
});

test('덧그린 고리는 조이지 않는다', () => {
  const state = emptyRun();
  state.mods.echo = 1;
  const enemy = target(state, EDGE + 12 + 1, 0);
  queueEcho(state, SQUARE);
  for (let tick = 0; tick < 120; tick += 1) updateEchoes(state);
  assert.equal(state.echoes.length, 0);
  assert.ok(!hurt(enemy));
});

test('상자는 그은 고리 그대로 열린다', () => {
  const state = emptyRun();
  state.boxes.push({ id: 999, x: EDGE + 5, y: 0, left: 30 });
  closeLoop(state, SQUARE);
  assert.equal(state.boxes.length, 1);
});

test('끌려온 느낌표에는 불이 붙지 않고, 괄호는 벗겨진다', () => {
  const fuse = beyond(5, 'bang');
  closeLoop(fuse.state, SQUARE);
  assert.equal(fuse.enemy.memory.fuse, undefined);
  assert.equal(fuse.state.hazards.length, 0);

  const bare = beyond(5, 'paren');
  closeLoop(bare.state, SQUARE);
  assert.equal(bare.enemy.memory.bare, 1);
});
