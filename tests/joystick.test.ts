/** 손가락으로 움직이기: 조이스틱의 방향과 따라오기, 두 번 톡 치기, 버리기. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DOUBLE_TAP } from '../src/app/double-tap.ts';
import { STICK } from '../src/app/joystick.ts';
import { createPointer } from '../src/app/pointer.ts';
import { VIEW } from '../src/data/rules.ts';
import { createStickMark } from '../src/render/stick-mark.ts';
import type { GameState } from '../src/sim/types.ts';
import { installCanvas } from './canvas.ts';
import { STILL, emptyRun } from './helpers.ts';

/** 휴대폰처럼 화면을 절반으로 줄여 (80, 0)에 놓았다. 자리는 창의 좌표(px)다. */
const [SCALE, LEFT] = [0.5, 80];

function finger(pointerType = 'touch') {
  const target = new EventTarget();
  const run = emptyRun();
  const world = { run: run as GameState | null, now: 0 };
  const pointer = createPointer(target, {
    toView: (x, y) => ({ x: (x - LEFT) / SCALE, y: y / SCALE }),
    playing: () => world.run,
    now: () => world.now,
  });
  const send = (type: string, x: number, y: number, extra: object = {}) => {
    const fields = { pointerId: 1, button: 0, buttons: 1, clientX: x, clientY: y, pointerType };
    target.dispatchEvent(Object.assign(new Event(type), fields, extra));
  };
  const tap = (x: number, y: number, hold = 80) => {
    send('pointerdown', x, y);
    world.now += hold;
    send('pointerup', x, y, { buttons: 0 });
  };
  return { pointer, run, world, send, tap };
}

const TINY = 1e-6;
const { radius, dead } = STICK;

test('누른 곳이 어디든 조이스틱 가운데에서 민 쪽으로 간다', () => {
  for (const type of ['touch', 'pen']) {
    const { pointer, send } = finger(type);
    send('pointerdown', 600, 100);
    assert.deepEqual(pointer.read(), STILL);
    assert.deepEqual(pointer.stick?.center, { x: 600, y: 100 });
    send('pointermove', 600 - 30, 100 + 20);
    assert.deepEqual(pointer.read(), { x: -30, y: 20 });
    send('pointerup', 570, 120, { buttons: 0 });
    assert.deepEqual(pointer.read(), STILL);
    assert.equal(pointer.stick, null);
    assert.equal(pointer.goal, null);
  }
});

test('가운데의 죽은 구역에서는 서 있고, 벗어나면 움직인다', () => {
  const { pointer, send } = finger();
  send('pointerdown', 20, 20);
  send('pointermove', 20 + dead, 20);
  assert.deepEqual(pointer.read(), STILL);
  send('pointermove', 20 + dead + 1, 20);
  assert.deepEqual(pointer.read(), { x: dead + 1, y: 0 });
  send('pointermove', 20, 20 - dead / 2);
  assert.deepEqual(pointer.read(), STILL);
});

test('원 안에서는 가운데가 그대로이고, 밖까지 밀면 손가락을 따라온다', () => {
  const { pointer, send } = finger();
  send('pointerdown', 300, 200);
  send('pointermove', 300 + radius, 200);
  assert.deepEqual(pointer.stick?.center, { x: 300, y: 200 });
  send('pointermove', 300 + radius * 4, 200);
  assert.ok(Math.abs((pointer.stick?.center.x ?? 0) - (300 + radius * 3)) < TINY);
  assert.equal(pointer.stick?.center.y, 200);
  // 처음 댄 곳보다 여전히 오른쪽이지만 따라온 가운데의 왼쪽이다.
  send('pointermove', 300 + radius * 3 - dead * 2, 200);
  const back = pointer.read();
  assert.ok(back.x < 0 && back.y === 0);
  send('pointermove', 0, 0);
  const { center, finger: tip } = pointer.stick ?? assert.fail();
  assert.ok(Math.abs(Math.hypot(tip.x - center.x, tip.y - center.y) - radius) < TINY);
});

/** 두 번 치고 목적지가 생겼는가 */
function twice(change: { hold?: number; second?: number; pause?: number; apart?: number }) {
  const { hold = 80, second = 80, pause = 100, apart = 0 } = change;
  const { pointer, world, tap } = finger();
  tap(300, 200, hold);
  assert.equal(pointer.goal, null);
  world.now += pause;
  tap(300 + apart, 200, second);
  return pointer.goal !== null;
}

test('두 번 치기는 짧게, 곧바로, 가까이에서 친 것만이다', () => {
  assert.ok(twice({}));
  assert.ok(twice({ hold: DOUBLE_TAP.hold - 1, second: DOUBLE_TAP.hold - 1 }));
  assert.ok(!twice({ hold: DOUBLE_TAP.hold }));
  assert.ok(!twice({ second: DOUBLE_TAP.hold }));
  assert.ok(twice({ pause: DOUBLE_TAP.pause }));
  assert.ok(!twice({ pause: DOUBLE_TAP.pause + 1 }));
  assert.ok(twice({ apart: DOUBLE_TAP.reach }));
  assert.ok(!twice({ apart: DOUBLE_TAP.reach + 1 }));
});

test('두 번 친 자리의 세계 좌표로 걸어가고, 한 번 대면 그만둔다', () => {
  const { pointer, run, tap, send } = finger();
  Object.assign(run.player, { x: 340, y: -75 });
  const [x, y] = [500, 90];
  tap(x, y);
  tap(x, y);
  const spot = {
    x: 340 + (x - LEFT) / SCALE - VIEW.width / 2,
    y: -75 + y / SCALE - VIEW.height / 2,
  };
  assert.deepEqual(pointer.goal, spot);
  assert.deepEqual(pointer.read(), { x: spot.x - 340, y: spot.y + 75 });
  send('pointerdown', 100, 100);
  assert.equal(pointer.goal, null);
  assert.deepEqual(pointer.read(), STILL);
});

test('민 것은 톡 친 것이 아니고, 세 번째 톡은 새로 센다', () => {
  const { pointer, send, tap } = finger();
  tap(300, 200);
  send('pointerdown', 300, 200);
  send('pointermove', 300 + dead + 5, 200);
  send('pointermove', 300, 200);
  send('pointerup', 300, 200, { buttons: 0 });
  assert.equal(pointer.goal, null);
  tap(300, 200);
  assert.equal(pointer.goal, null);
  tap(300, 200);
  assert.notEqual(pointer.goal, null);
  tap(300, 200);
  assert.equal(pointer.goal, null);
});

test('화면이 바뀌면 조이스틱과 앞의 톡을 버리고, 다시 대야 움직인다', () => {
  const { pointer, world, run, send, tap } = finger();
  send('pointerdown', 300, 200);
  send('pointermove', 340, 200);
  pointer.release();
  assert.equal(pointer.stick, null);
  send('pointermove', 260, 200);
  assert.deepEqual(pointer.read(), STILL);
  send('pointerup', 260, 200, { buttons: 0 });
  tap(300, 200);
  pointer.release();
  tap(300, 200);
  assert.equal(pointer.goal, null);
  world.run = null;
  send('pointerdown', 300, 200);
  world.run = run;
  assert.equal(pointer.stick, null);
});

test('올가미로 멈칫해도 조이스틱은 남고, 브라우저가 끊으면 사라진다', () => {
  const { pointer, send } = finger();
  send('pointerdown', 300, 200);
  send('pointermove', 340, 200);
  pointer.dropGoal();
  assert.deepEqual(pointer.read(), { x: 40, y: 0 });
  send('pointercancel', 340, 200);
  assert.equal(pointer.stick, null);
});

test('마우스에는 조이스틱이 없다', () => {
  const { pointer, send } = finger('mouse');
  send('pointerdown', 600, 100);
  assert.equal(pointer.stick, null);
  assert.notDeepEqual(pointer.read(), STILL);
});

test('조이스틱의 그림은 대고 있을 때만 보이고 손가락을 따라간다', () => {
  installCanvas();
  const parts: HTMLCanvasElement[] = [];
  const root = { hidden: true, append: (...items: HTMLCanvasElement[]) => parts.push(...items) };
  const draw = createStickMark(root as unknown as HTMLElement, radius);
  draw({ center: { x: 5, y: 6 }, finger: { x: 25, y: 6 } }, 'blue');
  assert.equal(root.hidden, false);
  assert.deepEqual(
    parts.map((part) => part.style.transform),
    ['translate(5px, 6px)', 'translate(25px, 6px)'],
  );
  draw(null, 'blue');
  assert.equal(root.hidden, true);
});
