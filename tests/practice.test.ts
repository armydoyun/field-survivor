/** 연습장: 네 걸음, 언제 저절로 열리는가, 기록에 남기지 않는 것. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRACTICE } from '../src/data/stages/practice.ts';
import { createPractice, step } from '../src/sim/index.ts';
import type { GameState } from '../src/sim/types.ts';
import { TICK } from '../src/data/rules.ts';
import { memoryStorage, openTab } from './browser.ts';

const STILL = { x: 0, y: 0 };

/** 목표에 서고, 걸음이 할 일을 대신 끝낸다. */
function pass(state: GameState): void {
  const { player, practice } = state;
  assert.ok(practice);
  if (practice.step === 'move') Object.assign(player, { x: practice.x, y: practice.y });
  if (practice.step === 'wrap') for (const enemy of state.enemies) enemy.hp = 0;
  if (practice.step === 'box') state.boxes = [];
  if (practice.step === 'grow') Object.assign(player, { x: practice.x, y: practice.y });
  for (let tick = 0; tick < 120 && state.practice?.step === practice.step; tick += 1) {
    step(state, STILL);
    if (state.status === 'choosing') return;
  }
}

test('네 걸음을 차례로 지나고, 다치지 않는다', () => {
  const state = createPractice();
  assert.equal(state.practice?.step, 'move');
  pass(state);
  assert.equal(state.practice?.step, 'wrap');
  assert.equal(state.enemies.length, PRACTICE.dust.spots.length);
  Object.assign(state.player, { x: state.enemies[0].x, y: state.enemies[0].y });
  for (let tick = 0; tick < 300; tick += 1) step(state, STILL);
  assert.equal(state.player.hp, state.player.maxHp);
  pass(state);
  assert.equal(state.practice?.step, 'box');
  assert.equal(state.boxes.length, 1);
  pass(state);
  assert.equal(state.practice?.step, 'grow');
  pass(state);
  assert.equal(state.status, 'choosing');
  assert.equal(state.player.level, 2);
});

test('목표를 두고 멀리 가면 목표가 따라온다', () => {
  const state = createPractice();
  state.player.x -= PRACTICE.leash * 2;
  step(state, STILL);
  assert.ok(state.practice);
  assert.ok(Math.abs(state.practice.x - state.player.x) <= PRACTICE.leash);
});

test('처음 켠 사람의 시작은 연습장이고, 건너뛰면 다시 열지 않는다', () => {
  const { storage, items } = memoryStorage();
  const { game } = openTab(storage);
  game.begin();
  assert.ok(game.run?.practice);
  game.pause();
  assert.equal(game.screen, 'play');
  for (let frame = 0; frame < 60 * 20; frame += 1) game.frame(TICK);
  assert.equal(items.has('margin.v1.run'), false);
  game.leavePractice();
  assert.equal(game.screen, 'select');
  assert.equal(game.profile.practiced, true);
  game.openTitle();
  game.begin();
  assert.equal(game.screen, 'select');
});

test('고리 만들기를 지난 사람에게는 고리 안내를 다시 하지 않는다', () => {
  const skipped = openTab(memoryStorage().storage).game;
  skipped.begin();
  skipped.leavePractice();
  assert.deepEqual(skipped.profile.guides, []);
  const { game } = openTab(memoryStorage().storage);
  game.begin();
  const run = game.run!;
  run.practice!.step = 'wrap';
  run.enemies = [];
  game.frame(TICK);
  assert.equal(run.practice?.step, 'box');
  assert.deepEqual(game.profile.guides, ['loop']);
});

test('고리를 닫아 본 기록이 있으면 저절로 열지 않는다', () => {
  const save = JSON.stringify({ version: 1, guides: ['loop'] });
  const { game } = openTab(memoryStorage({ 'margin.v1': save }).storage);
  game.begin();
  assert.equal(game.screen, 'select');
});

test('연습장을 다녀와도 하던 판은 남고 제목으로 간다', () => {
  const { storage, items } = memoryStorage();
  const { game } = openTab(storage);
  game.start();
  for (let frame = 0; frame < 60; frame += 1) game.frame(TICK);
  game.pause();
  const saved = items.get('margin.v1.run');
  assert.ok(saved);
  game.openTitle();
  game.openPractice();
  game.leavePractice();
  assert.equal(game.screen, 'title');
  assert.equal(items.get('margin.v1.run'), saved);
});
