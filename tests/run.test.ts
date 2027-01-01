/** 판의 진행: 결정성 · 레벨업 · 끝. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { META } from '../src/data/meta.ts';
import { passiveData } from '../src/data/passives.ts';
import { PLAYER } from '../src/data/rules.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { addPickup } from '../src/sim/drops.ts';
import { choose, reroll, step } from '../src/sim/index.ts';
import { nextRandom } from '../src/sim/rng.ts';
import { xpToNext } from '../src/sim/create-run.ts';
import type { GameState, Input } from '../src/sim/types.ts';
import { DOWN, RIGHT, STILL, emptyRun, hold, newRun, only } from './helpers.ts';

/** 시드로 정해지는 아무 입력. 레벨업은 첫 번째를 고른다. */
function playRandomly(state: GameState, ticks: number): void {
  const keys = { rng: 99 };
  let input: Input = STILL;
  const axis = () => (Math.floor(nextRandom(keys) * 3) - 1) as -1 | 0 | 1;
  for (let tick = 0; tick < ticks; tick += 1) {
    if (tick % 20 === 0) input = { x: axis(), y: axis() };
    step(state, input);
    if (state.status === 'choosing') choose(state, 0);
  }
}

test('같은 시드와 같은 입력은 같은 결과를 낸다', () => {
  const [a, b, other] = [newRun(), newRun(), newRun({ seed: 8 })];
  for (const state of [a, b, other]) playRandomly(state, 60 * 60);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.enemies, other.enemies);
});

test('대각선 이동도 같은 빠르기다', () => {
  const straight = emptyRun();
  const diagonal = emptyRun();
  hold(straight, RIGHT, 60);
  hold(diagonal, { x: 1, y: 1 }, 60);
  assert.ok(Math.abs(straight.player.x - PLAYER.speed) < 1e-6);
  const { x, y } = diagonal.player;
  assert.ok(Math.abs(Math.hypot(x, y) - PLAYER.speed) < 1e-6);
});

test('닿으면 다치고 무적 시간 동안은 다시 다치지 않는다', () => {
  const state = emptyRun();
  spawnEnemy(state, 'dust', 5, 0);
  assert.equal(only(hold(state, STILL, 30), 'hurt').length, 1);
  assert.equal(only(hold(state, STILL, 12), 'hurt').length, 1);
});

test('체력이 다하면 판이 끝나고 더 진행되지 않는다. 같은 틱의 경험치는 먹지 못한다', () => {
  const state = emptyRun();
  spawnEnemy(state, 'dust', 5, 0);
  addPickup(state, 'xp', 0, 0, 50);
  state.player.hp = 1;
  const events = hold(state, STILL, 1);
  assert.equal(state.status, 'dead');
  assert.equal(only(events, 'end')[0].result, 'dead');
  assert.equal(state.player.level, 1);
  const time = state.time;
  assert.equal(hold(state, RIGHT, 10).length, 0);
  assert.equal(state.time, time);
});

test('경험치가 여러 레벨치면 한 번에 하나씩 고른다', () => {
  const state = emptyRun();
  addPickup(state, 'xp', 0, 0, xpToNext(1) + xpToNext(2) + 3);
  hold(state, STILL, 1);
  assert.equal(state.player.level, 2);
  assert.equal(state.status, 'choosing');
  assert.equal(state.choices?.length, 3);
  choose(state, 9);
  assert.equal(state.status, 'choosing');
  choose(state, 0);
  assert.equal(state.player.level, 3);
  assert.equal(state.status, 'choosing');
  assert.equal(only(state.events, 'levelup')[0].level, 3);
  choose(state, 0);
  assert.equal(state.status, 'running');
  assert.equal(state.player.xp, 3);
});

test('선택지는 서로 다르고 이미 끝까지 키운 것은 나오지 않는다', () => {
  for (let seed = 0; seed < 40; seed += 1) {
    const state = newRun({ seed });
    Object.assign(state.weapons[0], { level: 5, evolution: 'A' });
    state.player.xp = 5;
    step(state, STILL);
    const keys = state.choices?.map((choice) => JSON.stringify(choice)) ?? [];
    assert.equal(new Set(keys).size, 3);
    assert.ok(!keys.some((key) => key.includes('pencil')));
  }
});

test('고를 것이 없으면 회복과 골드가 나오고 실제로 적용된다', () => {
  const state = newRun();
  let guard = 0;
  while (guard < 60) {
    state.player.xp = state.player.xpNeed;
    step(state, STILL);
    if (state.choices?.every((choice) => choice.kind === 'heal' || choice.kind === 'gold')) break;
    choose(state, 0);
    guard += 1;
  }
  assert.deepEqual(state.choices, [
    { kind: 'heal', amount: 30 },
    { kind: 'gold', amount: 25 },
  ]);
  state.player.hp = 50;
  choose(state, 0);
  assert.equal(state.player.hp, 80);
  // 칸 4개씩이 모두 끝까지 자라고, 무기는 완성형까지 골라야 남는 것이 없다.
  assert.equal(state.weapons.length, 4);
  assert.ok(state.weapons.every((slot) => slot.level === 5 && slot.evolution !== null));
  assert.equal(state.passives.length, 4);
  assert.ok(state.passives.every((slot) => slot.level === passiveData(slot.id).maxLevel));
});

test('새로고침은 남은 횟수만큼만 된다', () => {
  const state = newRun();
  state.player.xp = 5;
  step(state, STILL);
  assert.equal(state.player.rerolls, 1);
  reroll(state);
  assert.equal(state.player.rerolls, 0);
  const after = state.choices;
  reroll(state);
  assert.equal(state.choices, after);
});

test('영구 강화와 캐릭터 특성이 판에 적용된다', () => {
  const state = newRun({ meta: { paper: 5, hand: 2, rewrite: 3 } });
  const paper = META.find(({ id }) => id === 'paper')?.perLevel.maxHp ?? 0;
  assert.equal(state.player.maxHp, PLAYER.hp + paper * 5);
  assert.equal(state.player.hp, state.player.maxHp);
  assert.equal(state.player.rerolls, 4);
  assert.equal(state.trail.maxLength, 720);
  state.director.debt = -Infinity;
  hold(state, DOWN, 60);
  assert.ok(Math.abs(state.player.y - PLAYER.speed * 1.06) < 1e-6);
});
