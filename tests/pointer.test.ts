/** 마우스로 움직이기: 누르고 있기 · 짧게 누르기 · 버리기 · 키보드와 합치기. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blockContextMenu } from '../src/app/context-menu.ts';
import { createPointer } from '../src/app/pointer.ts';
import type { PointerControl } from '../src/app/pointer.ts';
import { createSteering } from '../src/app/steering.ts';
import { TICK, VIEW } from '../src/data/rules.ts';
import { step, walkStep } from '../src/sim/index.ts';
import type { GameState, Input } from '../src/sim/types.ts';
import { foe } from '../tools/look/state.ts';
import { memoryStorage, openTab } from './browser.ts';
import { DOWN, LEFT, RIGHT, STILL, UP, emptyRun } from './helpers.ts';

const CENTER = { x: VIEW.width / 2, y: VIEW.height / 2 };

/** 창이 화면의 절반 크기이고 (10, 20)만큼 밀려 있다. at은 플레이어에서 떨어진 거리(논리 px)다. */
function hand(run: GameState = emptyRun()) {
  const target = new EventTarget();
  const world = { run: run as GameState | null, now: 0 };
  const pointer = createPointer(target, {
    toView: (x, y) => ({ x: (x - 10) * 2, y: (y - 20) * 2 }),
    playing: () => world.run,
    now: () => world.now,
  });
  const send = (type: string, x: number, y: number, extra: object = {}) => {
    const clientX = (CENTER.x + x) / 2 + 10;
    const clientY = (CENTER.y + y) / 2 + 20;
    const fields = { pointerId: 1, button: 0, buttons: 1, clientX, clientY, ...extra };
    target.dispatchEvent(Object.assign(new Event(type), fields));
  };
  const tap = (x: number, y: number) => {
    send('pointerdown', x, y);
    world.now += 80;
    send('pointerup', x, y, { buttons: 0 });
  };
  return { pointer, run, world, send, tap };
}

/** 방향대로 걷는다. 멈출 때까지 걸린 틱 */
function walk(run: GameState, pointer: PointerControl, limit = 600): number {
  for (let count = 0; count < limit; count += 1) {
    const input = pointer.read();
    if (input.x === 0 && input.y === 0) return count;
    step(run, input);
  }
  return limit;
}

test('누르고 있으면 누른 쪽으로, 끌면 끈 쪽으로 계속 간다', () => {
  const { pointer, run, send, world } = hand();
  send('pointerdown', 200, -100);
  assert.deepEqual(pointer.read(), { x: 200, y: -100 });
  assert.equal(walk(run, pointer, 120), 120);
  assert.deepEqual(pointer.read(), { x: 200, y: -100 });
  assert.equal(pointer.goal, null);
  send('pointermove', -50, 80);
  assert.deepEqual(pointer.read(), { x: -50, y: 80 });
  world.now += 1000;
  send('pointerup', -50, 80, { buttons: 0 });
  assert.deepEqual(pointer.read(), STILL);
  assert.equal(pointer.goal, null);
});

test('짧게 누르면 그 자리까지 걸어가 떨지 않고 멈춘다', () => {
  for (const speed of [0, 0.37]) {
    const { pointer, run, tap } = hand();
    run.mods.speed = speed;
    run.player.x = 340;
    run.player.y = -75;
    tap(213, 91);
    assert.deepEqual(pointer.goal, { x: 553, y: 16 });
    const ticks = walk(run, pointer);
    assert.ok(Math.abs(ticks * walkStep(run) - Math.hypot(213, 91)) <= walkStep(run));
    assert.ok(Math.hypot(run.player.x - 553, run.player.y - 16) <= walkStep(run));
    assert.equal(pointer.goal, null);
    assert.deepEqual(pointer.read(), STILL);
  }
});

test('짧게 누르는 사이에 걸었어도 처음 누른 자리로 간다', () => {
  const { pointer, run, send, world } = hand();
  send('pointerdown', 300, 0);
  walk(run, pointer, 6);
  assert.ok(run.player.x > 0);
  world.now += 6 * TICK * 1000;
  send('pointerup', 300, 0, { buttons: 0 });
  assert.deepEqual(pointer.goal, { x: 300, y: 0 });
});

test('캐릭터를 누르면 가던 길을 멈춘다', () => {
  const { pointer, tap } = hand();
  tap(200, 0);
  assert.notEqual(pointer.goal, null);
  tap(3, -4);
  assert.equal(pointer.goal, null);
  assert.deepEqual(pointer.read(), STILL);
});

test('왼쪽 버튼만, 판을 하는 화면에서만, 버튼 밖에서만 움직인다', () => {
  const { pointer, send, world, run } = hand();
  send('pointerdown', 200, 0, { button: 2, buttons: 2 });
  assert.deepEqual(pointer.read(), STILL);
  world.run = null;
  send('pointerdown', 200, 0);
  world.run = run;
  send('pointermove', 200, 0);
  send('pointerup', 200, 0, { buttons: 0 });
  assert.deepEqual(pointer.read(), STILL);
  assert.equal(pointer.goal, null);
});

test('우클릭 메뉴는 뜨지 않고, 누른 채 걷던 것은 오른쪽을 눌렀다 떼도 이어진다', () => {
  const { pointer, send } = hand();
  send('pointerdown', 200, 0);
  // 다른 버튼을 함께 누르고 떼는 것은 pointerdown · up이 아니라 pointermove로 온다.
  send('pointermove', 200, 0, { button: 2, buttons: 3 });
  assert.deepEqual(pointer.read(), { x: 200, y: 0 });
  send('pointermove', 200, 0, { button: 2, buttons: 1 });
  assert.deepEqual(pointer.read(), { x: 200, y: 0 });

  const page = new EventTarget();
  blockContextMenu(page);
  const menu = new Event('contextmenu', { cancelable: true });
  page.dispatchEvent(menu);
  assert.ok(menu.defaultPrevented);
});

test('다른 손가락은 무시하고, 창 밖에서 뗀 것도 안다', () => {
  const { pointer, send, world } = hand();
  send('pointerdown', 200, 0);
  send('pointerdown', -200, 0, { pointerId: 2 });
  send('pointermove', -200, 0, { pointerId: 2 });
  send('pointerup', -200, 0, { pointerId: 2, buttons: 0 });
  assert.deepEqual(pointer.read(), { x: 200, y: 0 });
  world.now += 1000;
  send('pointermove', 90, 0, { buttons: 0 });
  assert.deepEqual(pointer.read(), STILL);
});

test('버린 뒤에는 누르고 있던 것을 끌거나 떼어도 움직이지 않는다', () => {
  const { pointer, send } = hand();
  send('pointerdown', 200, 0);
  pointer.release();
  send('pointermove', 100, 50);
  assert.deepEqual(pointer.read(), STILL);
  send('pointerup', 100, 50, { buttons: 0 });
  assert.equal(pointer.goal, null);
});

test('이동 키를 누르면 목적지를 지우고, 키를 떼도 되살아나지 않는다', () => {
  const { pointer, tap } = hand();
  let keys: Input = STILL;
  const steering = createSteering({ read: () => keys, release() {} }, pointer);
  tap(200, 0);
  assert.deepEqual(steering.read(), { x: 200, y: 0 });
  keys = { x: 0, y: 1 };
  assert.deepEqual(steering.read(), keys);
  keys = STILL;
  assert.deepEqual(steering.read(), STILL);
});

/** Game에 끼우는 가짜 포인터. 무엇이 불렸는지 적는다. */
function watched() {
  const calls: string[] = [];
  const pointer = {
    goal: null,
    dropGoal: () => void calls.push('drop'),
    release: () => void calls.push('release'),
  };
  const { game, input } = openTab(memoryStorage().storage, { x: 1, y: 0 }, pointer);
  return { game, input, calls };
}

test('화면이 바뀌거나 F9로 숨기면 누른 것과 목적지를 버린다', () => {
  const { game, calls } = watched();
  game.start();
  for (const change of [
    () => game.pause(),
    () => game.resume(),
    () => game.setCovered(true),
    () => game.setCovered(false),
    () => game.quit(),
  ]) {
    calls.length = 0;
    change();
    assert.ok(calls.includes('release'));
  }
});

test('올가미로 지워 멈칫하면 목적지만 버린다', () => {
  const { game, input, calls } = watched();
  game.start();
  const { run } = game;
  assert.ok(run);
  Object.assign(run, { enemies: [foe('dust', 70, 70, { hp: 1 })], weapons: [] });
  run.director.debt = -Infinity;
  calls.length = 0;
  for (const side of [RIGHT, DOWN, LEFT, UP]) {
    Object.assign(input, side);
    const ticks = Math.ceil(150 / walkStep(run));
    for (let tick = 0; tick < ticks && run.stats.loops === 0; tick += 1) game.frame(TICK);
  }
  assert.equal(run.stats.loops, 1);
  assert.deepEqual(calls, ['drop']);
});
