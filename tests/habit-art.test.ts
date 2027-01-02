import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { addHush, addNeat } from '../src/render/habit-marks.ts';
import type { HabitMark } from '../src/render/habit-marks.ts';
import { drawHabits } from '../src/render/habit-rings.ts';
import type { Effects } from '../src/render/effects.ts';
import { drawCheck } from '../src/render/status/check.ts';
import { drawSmear } from '../src/render/status/slow.ts';
import { drawSpeedLines } from '../src/render/status/fast.ts';
import { drawEllipsis } from '../src/render/status/hush.ts';
import { inkOf } from '../src/render/ink.ts';
import { drawDabs, drawPools } from '../src/render/paint-pool.ts';
import type { Scene } from '../src/render/scene.ts';
import { createSprites } from '../src/render/sprites.ts';
import { createRun } from '../src/sim/index.ts';

const RING = Array.from({ length: 40 }, (_, index) => {
  const angle = (index / 40) * Math.PI * 2;
  return { x: Math.cos(angle) * 90, y: Math.sin(angle) * 90 };
});

/** 붓이 받은 부름을 그대로 적는다. */
function trace(draw: (scene: Scene) => void, clock: number, reducedEffects: boolean): string {
  const calls: string[] = [];
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) =>
      target[key] ?? ((...args: unknown[]) => calls.push(`${key} ${JSON.stringify(args)}`)),
  });
  // 구워 두는 그림(물감)의 붓질도 같은 곳에 적는다.
  Object.assign(globalThis, {
    document: { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) },
  });
  const state = createRun({ seed: 1, characterId: 'painter', meta: {} });
  state.pools.push({ points: RING, left: 2 });
  const settings = { ...DEFAULT_SETTINGS, reducedEffects };
  const sprites = createSprites();
  draw({ pen, state, sprites, settings, clock, ink: inkOf('blue') } as unknown as Scene);
  assert.ok(calls.length > 0);
  return calls.join('\n');
}

function marks(add: (fx: Effects) => void): HabitMark[] {
  const fx = { habits: [], labels: [] } as unknown as Effects;
  add(fx);
  for (const mark of fx.habits) mark.age = 0.3;
  return fx.habits;
}

const neat = marks((fx) => addNeat(fx, { type: 'neat', points: RING, drawn: RING }, inkOf('blue')));
const hush = marks((fx) => addHush(fx, { type: 'hush', points: RING, x: 0, y: 0 }, inkOf('blue')));

const ART: Record<string, (scene: Scene) => void> = {
  물감: drawPools,
  '물감 방울': (scene) => drawDabs(scene, { x: 0, y: 0 }, { radius: 11, seed: 3, alpha: 1 }),
  '교정 표시': (scene) => drawCheck(scene, { x: 0, y: 0 }, { radius: 11, seed: 3, left: 2 }),
  '멈춘 …': (scene) => drawEllipsis(scene, { x: 0, y: 0 }, 11, 3),
  속도선: (scene) =>
    drawSpeedLines(scene, { x: 0, y: 0 }, { radius: 9, facing: { x: 1, y: 0 }, left: 1 }),
  '느려짐 자국': (scene) => drawSmear(scene, { x: 0, y: 0 }, { radius: 11, seed: 3, alpha: 1 }),
  '반듯 둘레': (scene) => drawHabits(scene, neat),
  '정숙 호': (scene) => drawHabits(scene, hush),
};

test("버릇의 그림은 라인 보일로 장이 바뀌고, '이펙트 줄이기'면 멈춘다", () => {
  for (const [name, draw] of Object.entries(ART)) {
    assert.notEqual(trace(draw, 0.2, false), trace(draw, 0, false), name);
    assert.equal(trace(draw, 0.2, true), trace(draw, 0, true), name);
  }
});
