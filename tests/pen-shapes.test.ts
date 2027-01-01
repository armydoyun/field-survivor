/** 바로 긋는 도형의 결: 장마다 다르고, 같은 장이면 같고, 크게 벗어나지 않는다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wobbledArc } from '../src/render/pen-shapes.ts';

test('흔들린 원은 장마다 다르고 반지름에서 1px 남짓만 벗어난다', () => {
  const [first, again, next] = [0, 0, 1].map((frame) => wobbledArc(60, 0, Math.PI * 2, frame));
  assert.deepEqual(first, again);
  assert.notDeepEqual(first, next);
  for (const { x, y } of [...first, ...next]) assert.ok(Math.abs(Math.hypot(x, y) - 60) < 1.5);
});
