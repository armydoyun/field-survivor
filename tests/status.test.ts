import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { inkOf } from '../src/render/ink.ts';
import type { Scene } from '../src/render/scene.ts';
import { createSprites } from '../src/render/sprites.ts';
import { drawSpeedLines } from '../src/render/status/fast.ts';
import { myStatusLeft } from '../src/sim/index.ts';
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
