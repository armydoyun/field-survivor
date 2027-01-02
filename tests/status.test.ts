import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { inkOf } from '../src/render/ink.ts';
import type { Scene } from '../src/render/scene.ts';
import { createSprites } from '../src/render/sprites.ts';
import { drawSpeedLines } from '../src/render/status/fast.ts';
import { SLOW_LINGER } from '../src/data/statuses.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { foeStatusLeft, myStatusLeft, step } from '../src/sim/index.ts';
import { emptyRun } from './helpers.ts';

/** 속도선이 화면에서 뻗는 가장 먼 거리(굽는 붓이 받은 점에서 읽는다). 안 그리면 0 */
function reachAt(left: number): number {
  let far = 0;
  const note = (x: number) => (far = Math.max(far, -x));
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) =>
      target[key] ??
      (key === 'moveTo' || key === 'lineTo'
        ? note
        : key === 'createPattern'
          ? () => null
          : () => {}),
  });
  Object.assign(globalThis, {
    document: { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) },
  });
  const state = emptyRun({ characterId: 'prankster' });
  const settings = { ...DEFAULT_SETTINGS };
  const scene = { pen, state, settings, clock: 0, ink: inkOf('blue'), sprites: createSprites() };
  const { radius, facing } = state.player;
  drawSpeedLines(scene as unknown as Scene, { x: 0, y: 0 }, { radius, facing, left });
  return far;
}

test('속도선은 남은 시간이 0.3초 아래면 짧아지고, 끝나면 없다', () => {
  assert.equal(reachAt(1), reachAt(0.3));
  assert.ok(reachAt(0.15) < reachAt(0.3));
  assert.ok(reachAt(0.05) < reachAt(0.15));
  assert.equal(reachAt(0), 0);
});

test('빨라짐의 남은 시간은 player.haste다', () => {
  const state = emptyRun({ characterId: 'prankster' });
  assert.equal(myStatusLeft('fast', state.player), 0);
  state.player.haste = 0.4;
  assert.equal(myStatusLeft('fast', state.player), 0.4);
});

/** 지우개 가루 위에 적 하나를 두고 한 틱 돌린다. */
function onCrumbs(type: 'dust' | 'crumple') {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  const enemy = spawnEnemy(state, type, 300, 0);
  state.zones.push({
    id: 999,
    weapon: 'eraser',
    kind: 'crumbs',
    x: 300,
    y: 0,
    shape: { type: 'circle', radius: 80 },
    damage: 0,
    life: 5,
    lifeTotal: 5,
    px: 300,
    py: 0,
    timer: 5,
    memory: {},
  });
  step(state, { x: 0, y: 0 });
  return { state, enemy };
}

test('느려진 틱에만 slowed를 적고, 표시는 벗어난 뒤 잠시 남았다가 사라진다', () => {
  const { state, enemy } = onCrumbs('dust');
  const at = enemy.memory.slowed;
  assert.ok(at !== undefined);
  assert.ok(foeStatusLeft('slow', enemy, state.time) > 0);
  state.zones.length = 0;
  step(state, { x: 0, y: 0 });
  assert.equal(enemy.memory.slowed, at);
  assert.equal(foeStatusLeft('slow', enemy, at + SLOW_LINGER), 0);
});

test('느려지지 않는 보스와 가루 밖의 적에는 적지 않는다', () => {
  assert.equal(onCrumbs('crumple').enemy.memory.slowed, undefined);
  const state = emptyRun();
  const free = spawnEnemy(state, 'dust', 300, 0);
  step(state, { x: 0, y: 0 });
  assert.equal(free.memory.slowed, undefined);
  assert.equal(foeStatusLeft('slow', free, state.time), 0);
});
