/** 지우개에 문질리는 적: 속칠은 많이, 선과 가장자리는 조금 지우고, 간격이 긴 피해에도 깜빡이지 않는다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { TICK } from '../src/data/rules.ts';
import { ERASER } from '../src/data/weapon-rules.ts';
import { consumeEvents } from '../src/render/effect-events.ts';
import { createEffects } from '../src/render/effects.ts';
import { COLOR } from '../src/render/palette.ts';
import { rubPixels } from '../src/render/rub-coat.ts';
import { wearLook } from '../src/render/wear-timing.ts';
import { emptyRun } from './helpers.ts';

const SIZE = 40;

/** 가운데가 (20, 20)인 둥근 그림: 반지름 안쪽은 fill, 바깥 2px은 먹선 */
function disc(fill: string): Uint8ClampedArray {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const gap = Math.hypot(x - 20, y - 20);
      if (gap > 15) continue;
      const color = gap > 13 ? COLOR.ink : fill;
      const rgb = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
      data.set([...rgb, 255], (y * SIZE + x) * 4);
    }
  }
  return data;
}

/** 덧칠이 가장 짙은 곳의 값: 속(가장자리에서 먼 곳)과 둘레의 선 */
function rubbed(fill: string, boss = false): { inner: number; edge: number; outside: number } {
  const where = { size: SIZE, scale: 1, centerX: 20, centerY: 20, radius: 14, boss };
  const out = rubPixels(disc(fill), where);
  const most = (from: number, to: number) => {
    let best = 0;
    for (let at = 0; at < SIZE * SIZE; at += 1) {
      const gap = Math.hypot((at % SIZE) - 20, Math.floor(at / SIZE) - 20);
      if (gap >= from && gap <= to) best = Math.max(best, out[at * 4 + 3] / 255);
    }
    return best;
  };
  return { inner: most(0, 8), edge: most(13.5, 15), outside: most(15.5, 30) };
}

test('속칠은 많이 지우고 윤곽은 남기며, 먹칠한 몸도 같다', () => {
  for (const fill of [COLOR.inkWash, COLOR.paperBright, COLOR.ink]) {
    const { inner, edge, outside } = rubbed(fill);
    assert.ok(inner > 0.8, `${fill} 속 ${inner}`);
    assert.ok(edge <= 0.4, `${fill} 선 ${edge}`);
    assert.equal(outside, 0);
    assert.ok(rubbed(fill, true).inner < inner, '보스는 옅게');
  }
  assert.equal(rubbed(COLOR.danger).inner, 0, '위험의 빨강');
});

test('지우개의 피해는 번쩍이지 않고, 가장 긴 간격에도 옅어지지 않는다', () => {
  const fx = createEffects();
  const state = emptyRun();
  const hit = { type: 'hit', target: 1, source: 'eraser', x: 0, y: 0, amount: 5 } as const;
  const gap = Math.ceil(ERASER.dustTick / TICK) + 1;
  for (let tick = 0; tick <= gap * 3; tick += 1) {
    state.time = tick * TICK;
    consumeEvents(fx, tick % gap === 0 ? [hit] : [], state, DEFAULT_SETTINGS);
    assert.equal(wearLook(fx.rubs, 1, state.time, false)?.alpha, 1, String(tick));
  }
  assert.equal(fx.flashes.size, 0);
});
