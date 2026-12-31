/** 그리기가 오류 없이 돌고 연출이 끝나는가. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VIEW } from '../src/data/rules.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { advanceEffects, createEffects } from '../src/render/effects.ts';
import { consumeEvents } from '../src/render/effect-events.ts';
import { createRenderer } from '../src/render/index.ts';
import { edgePoint } from '../src/render/boss-arrows.ts';
import { COLOR } from '../src/render/palette.ts';
import { PARTICLE_LIMIT } from '../src/render/particles.ts';
import { bossSheetState, eventsFor, everyWeapon } from './render-scene.ts';
import { installCanvas } from './canvas.ts';
import { emptyRun } from './helpers.ts';

function paint(state: ReturnType<typeof emptyRun>, settings = DEFAULT_SETTINGS) {
  const { canvas, painted } = installCanvas();
  const renderer = createRenderer(canvas);
  renderer.resize(1);
  renderer.consume(eventsFor(state), state, settings);
  for (let frame = 0; frame < 4; frame += 1) {
    renderer.draw(state, 1, settings);
    renderer.advance(0.03);
  }
  return painted;
}

const REDS = [COLOR.danger, COLOR.dangerDark, 'rgba(214, 69, 69'];

test('내 공격(발사체 · 범위 · 휘두르기 · 올가미)에는 빨강을 쓰지 않는다', () => {
  for (const evolution of [null, 'A', 'B'] as const) {
    const { colors } = paint(everyWeapon(evolution));
    assert.ok(colors.size > 0);
    for (const red of REDS) {
      assert.ok(![...colors].some((color) => color.startsWith(red)), `${evolution}: ${red}`);
    }
  }
});

test('모든 적 · 보스와 모르는 id · kind · 무기도 그린다', () => {
  assert.doesNotThrow(() => paint(bossSheetState()));
});

test('위험은 빨강으로 그린다', () => {
  assert.ok(paint(bossSheetState()).colors.has(COLOR.danger));
});

test('흔들림을 끄면 올가미 뒤에도 화면이 움직이지 않는다', () => {
  const still = { ...DEFAULT_SETTINGS, shake: false };
  const world = (painted: ReturnType<typeof paint>) =>
    painted.moves.filter(([x, y]) => Math.abs(x - VIEW.width / 2) < 20 && y > VIEW.height / 3);
  const moved = world(paint(everyWeapon(null)));
  const fixed = world(paint(everyWeapon(null), still));
  assert.ok(moved.some(([x, y]) => x !== VIEW.width / 2 || y !== VIEW.height / 2));
  assert.ok(fixed.every(([x, y]) => x === VIEW.width / 2 && y === VIEW.height / 2));
});

test('파티클은 상한을 넘지 않고, 이펙트를 줄이면 적게 뿌린다', () => {
  const count = (reducedEffects: boolean, repeats: number) => {
    const state = everyWeapon(null);
    const fx = createEffects();
    const events = eventsFor(state);
    for (let index = 0; index < repeats; index += 1) {
      consumeEvents(fx, events, state, { ...DEFAULT_SETTINGS, reducedEffects });
      advanceEffects(fx, 1 / 600);
      assert.ok(fx.particles.length <= PARTICLE_LIMIT);
    }
    return fx.particles.length;
  };
  assert.equal(count(false, 40), PARTICLE_LIMIT);
  assert.ok(count(true, 1) < count(false, 1));
});

test('피해 숫자를 끄면 숫자를 띄우지 않는다', () => {
  const state = emptyRun();
  const fx = createEffects();
  const hit = { type: 'hit', target: 1, source: 'pencil', x: 0, y: 0, amount: 10 } as const;
  consumeEvents(fx, [hit], state, { ...DEFAULT_SETTINGS, damageNumbers: false });
  assert.equal(fx.labels.length, 0);
  consumeEvents(fx, [hit], state, DEFAULT_SETTINGS);
  assert.equal(fx.labels.length, 1);
});

test('화면 밖 보스 표시는 어느 방향이든 화면 안에 있다', () => {
  for (let step = 0; step < 36; step += 1) {
    const angle = (step / 36) * Math.PI * 2;
    const at = edgePoint(Math.cos(angle) * 3000, Math.sin(angle) * 3000);
    assert.ok(at.x > 0 && at.x < VIEW.width && at.y > 0 && at.y < VIEW.height);
  }
});
