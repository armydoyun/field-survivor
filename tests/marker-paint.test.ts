/** 형광펜에 맞은 적의 칠: 언제 얼마나 칠해져 있나와, 어느 색이 칠해지나. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { TICK } from '../src/data/rules.ts';
import { weaponData } from '../src/data/weapons.ts';
import { consumeEvents } from '../src/render/effect-events.ts';
import { createEffects } from '../src/render/effects.ts';
import { paintPixels } from '../src/render/marker-coat.ts';
import {
  PAINT_HOLD,
  WEAR_FADE,
  WEAR_WIPE,
  addWear,
  createWears,
  pruneWears,
  wearLook,
} from '../src/render/wear-timing.ts';
import { COLOR } from '../src/render/palette.ts';
import type { DamageSource } from '../src/sim/types.ts';
import { foe, loopEvents } from '../tools/look/state.ts';
import { emptyRun } from './helpers.ts';

test('맞는 동안은 계속 칠해진 채이고, 긋는 움직임은 처음 한 번이다', () => {
  const paints = createWears(PAINT_HOLD);
  const interval = weaponData('marker').levels[0].tick!;
  // 틱의 반올림으로 한 틱 늦게 맞아도 옅어지지 않는다.
  const gap = Math.ceil(interval / TICK) + 1;
  addWear(paints, 7, 0);
  assert.deepEqual(wearLook(paints, 7, 0, false), { alpha: 1, wipe: 0 });
  for (let tick = 1; tick <= gap * 6; tick += 1) {
    const time = tick * TICK;
    if (tick % gap === 0) addWear(paints, 7, time);
    const look = wearLook(paints, 7, time, false)!;
    assert.equal(look.alpha, 1);
    assert.equal(look.wipe, Math.min(1, time / WEAR_WIPE));
  }
});

test('벗어나면 옅어져 사라지고, 사라진 뒤에 맞으면 다시 긋는다', () => {
  const paints = createWears(PAINT_HOLD);
  addWear(paints, 1, 10);
  const fading = wearLook(paints, 1, 10 + PAINT_HOLD + WEAR_FADE / 2, false)!;
  assert.ok(Math.abs(fading.alpha - 0.5) < 1e-9);
  // 옅어지는 중에 다시 맞으면 긋지 않고 바로 진해진다.
  addWear(paints, 1, 10.5);
  assert.deepEqual(wearLook(paints, 1, 10.5, false), { alpha: 1, wipe: 1 });
  const gone = 10.5 + PAINT_HOLD + WEAR_FADE;
  assert.equal(wearLook(paints, 1, gone + 0.001, false), null);
  pruneWears(paints, gone + 0.001);
  assert.equal(paints.byId.size, 0);
  addWear(paints, 1, 20);
  assert.equal(wearLook(paints, 1, 20, false)!.wipe, 0);
  // '이펙트 줄이기'면 긋는 움직임이 없다.
  assert.equal(wearLook(paints, 1, 20, true)!.wipe, 1);
});

test('형광펜 피해는 번쩍이지 않고 칠하고, 테이프도 번쩍이지 않고, 다른 무기는 번쩍인다', () => {
  const fx = createEffects();
  const hit = (target: number, source: DamageSource) =>
    ({ type: 'hit', target, source, x: 0, y: 0, amount: 5 }) as const;
  const state = emptyRun();
  state.time = 3;
  const events = [hit(1, 'marker'), hit(2, 'pencil'), hit(3, 'tape')];
  consumeEvents(fx, events, state, DEFAULT_SETTINGS);
  assert.deepEqual([...fx.flashes.keys()], [2]);
  assert.deepEqual([...fx.paints.byId], [[1, { since: 3, last: 3 }]]);
});

test('올가미로 지워지는 적은 입고 있던 칠 그대로 지워진다', () => {
  const fx = createEffects();
  const state = emptyRun();
  state.time = 1;
  const hit = { type: 'hit', target: 1, source: 'marker', x: 0, y: 0, amount: 5 } as const;
  consumeEvents(fx, [hit], state, DEFAULT_SETTINGS);
  state.time = 1.2;
  consumeEvents(fx, loopEvents([foe('dust', 0, 0, { id: 1 })], 60), state, DEFAULT_SETTINGS);
  assert.deepEqual(fx.loops[0].ghosts[0].worn, { boss: false, paint: { alpha: 1, wipe: 1 } });
});

test('밝은 곳만 노래지고 잉크 선 · 위험의 빨강 · 투명한 곳은 그대로다', () => {
  const rgba = (color: string, alpha = 255) => [
    ...[1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)),
    alpha,
  ];
  const kept = [...rgba(COLOR.ink), ...rgba(COLOR.danger), ...rgba(COLOR.paper, 0)];
  const data = new Uint8ClampedArray([...kept, ...rgba(COLOR.paperBright), ...rgba(COLOR.steel)]);
  paintPixels(data);
  assert.deepEqual([...data.slice(0, 12)], kept);
  for (const at of [12, 16]) {
    const [red, green, blue, alpha] = data.slice(at, at + 4);
    assert.ok(red > 220 && green > 190 && blue < 95, `${red},${green},${blue}`);
    assert.equal(alpha, 255);
  }
});
