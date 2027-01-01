/** 테이프에 붙은 적의 조각: 붙어 있는 동안은 그대로, 풀리면 옅어진다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK } from '../src/data/rules.ts';
import { PATCH_FADE, patchAlpha } from '../src/render/tape-patch.ts';
import { addZone, spawnEnemy } from '../src/sim/entities.ts';
import { emptyRun, hold, STILL } from './helpers.ts';

test('조각은 붙어 있는 동안 그대로이고 풀리면 짧게 옅어진다', () => {
  const until = 5;
  assert.equal(patchAlpha(until, until - 1), 1);
  assert.equal(patchAlpha(until, until), 1);
  assert.ok(Math.abs(patchAlpha(until, until + PATCH_FADE / 2) - 0.5) < 1e-9);
  assert.equal(patchAlpha(until, until + PATCH_FADE + TICK), 0);
  assert.equal(patchAlpha(undefined, until), 0);
});

test('테이프에 붙어 멈춰 있는 틱마다 조각이 있어, 심과 번갈아 보이지 않는다', () => {
  const state = emptyRun();
  const zone = addZone(state, {
    weapon: 'tape',
    kind: 'tape',
    x: 100,
    y: -100,
    shape: { type: 'band', angle: Math.PI / 2, length: 200, width: 26 },
    damage: 6,
    life: 2.5,
  });
  Object.assign(zone.memory, { hold: 1, chain: 0, snap: 0 });
  const enemy = spawnEnemy(state, 'blot', 100, 0);
  enemy.speed = 0;
  let stunned = 0;
  for (let tick = 0; tick < 90; tick += 1) {
    hold(state, STILL, 1);
    if (enemy.stun <= 0) continue;
    stunned += 1;
    assert.ok(patchAlpha(enemy.memory.taped, state.time) > 0.8, String(tick));
  }
  assert.ok(stunned >= 59);
  assert.equal(patchAlpha(enemy.memory.taped, state.time), 0);
});
