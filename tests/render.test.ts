/** 그리기가 오류 없이 돌고 연출이 끝나는가. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VIEW } from '../src/data/rules.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { advanceEffects, createEffects } from '../src/render/effects.ts';
import { consumeEvents } from '../src/render/effect-events.ts';
import { createRenderer } from '../src/render/index.ts';
import { edgePoint } from '../src/render/boss-arrows.ts';
import { APPEAR_TIME, labelPose } from '../src/render/float-text.ts';
import { LOOP_SHAKE } from '../src/render/loop-events.ts';
import { COLOR } from '../src/render/palette.ts';
import { PARTICLE_LIMIT } from '../src/render/particles.ts';
import type { Scene } from '../src/render/scene.ts';
import { drawWrapMarks } from '../src/render/wrap-marks.ts';
import type { Enemy, GameEvent } from '../src/sim/types.ts';
import { attackEvent, ringPoints, wrapEvent } from '../tools/look/effect-sheets.ts';
import { foe, hazard, join } from '../tools/look/state.ts';
import { INKS } from '../src/data/inks.ts';
import { bossSheetState, eventsFor, everyWeapon, wrapScene } from './render-scene.ts';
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

test('피해 숫자는 끔 · 큰 적만 · 전부를 따른다', () => {
  const state = emptyRun();
  const elite = foe('dust', 0, 0, { rank: 'elite' });
  const small = foe('dust', 40, 0);
  state.enemies.push(elite, small);
  const hit = (target: number) =>
    ({ type: 'hit', target, source: 'pencil', x: 0, y: 0, amount: 10 }) as const;
  // 보스는 이 틱에 쓰러져 상태에 없다.
  const down = {
    type: 'kill',
    target: 999,
    source: 'pencil',
    enemy: 'crumple',
    rank: 'boss',
  } as const;
  const events: GameEvent[] = [
    hit(elite.id),
    hit(small.id),
    hit(999),
    { ...down, x: 0, y: 0, radius: 40, angle: 0 },
  ];
  const shown = (damageNumbers: boolean, allNumbers: boolean) => {
    const fx = createEffects();
    consumeEvents(fx, events, state, { ...DEFAULT_SETTINGS, damageNumbers, allNumbers });
    return fx.labels.filter((label) => label.text === '10').length;
  };
  assert.equal(shown(false, false), 0);
  assert.equal(shown(true, false), 2);
  assert.equal(shown(true, true), 3);
});

test('찬 체력은 내 점 위에 작게 뜨고, 반올림해 0이면 뜨지 않는다', () => {
  const texts = (amount: number) => {
    const fx = createEffects();
    consumeEvents(fx, [{ type: 'heal', amount }], emptyRun(), DEFAULT_SETTINGS);
    return fx.labels.map((label) => label.text);
  };
  assert.deepEqual(texts(2), ['체력 +2']);
  assert.deepEqual(texts(0.01), []);
});

test('화면 밖 보스 표시는 어느 방향이든 화면 안에 있다', () => {
  for (let step = 0; step < 36; step += 1) {
    const angle = (step / 36) * Math.PI * 2;
    const at = edgePoint(Math.cos(angle) * 3000, Math.sin(angle) * 3000);
    assert.ok(at.x > 0 && at.x < VIEW.width && at.y > 0 && at.y < VIEW.height);
  }
});

const ATTACKS = ['dash', 'scatter', 'puddle', 'blade', 'summon', 'suck', 'shot'] as const;

/** 1.1의 새 이벤트가 한꺼번에 온 틱 */
function newEvents() {
  const points = ringPoints(0, 0, 90);
  return [
    ...ATTACKS.flatMap((attack) =>
      (['warn', 'act'] as const).map((phase) => attackEvent(attack, phase, 30, 30)),
    ),
    wrapEvent('unfold', -100, 0, 46),
    wrapEvent('wipe', 0, 100, 62),
    wrapEvent('jam', 100, 0, 64),
    { type: 'erase', owner: 'pin', x: 0, y: -40, radius: 6, angle: 0 } as const,
    {
      type: 'kill',
      target: 9001,
      source: 'echo',
      enemy: 'dust',
      rank: 'normal',
      x: 20,
      y: 20,
      radius: 11,
      angle: 0,
    } as const,
    { type: 'echo', points, kills: 1, hits: 0 } as const,
    { type: 'stamp', stamp: 'firstLoop' } as const,
  ];
}

test('감싸기 · 덧그리기 · 공격 · 탄 지우기 · 도장 이벤트와 새 상태를 그린다', () => {
  const state = wrapScene();
  const { canvas, painted } = installCanvas();
  const renderer = createRenderer(canvas);
  renderer.resize(1);
  renderer.consume(newEvents(), state, DEFAULT_SETTINGS);
  assert.ok(renderer.isBusy(), '덧그린 고리의 연출이 돈다');
  for (let frame = 0; frame < 90; frame += 1) {
    renderer.draw(state, 1, DEFAULT_SETTINGS);
    renderer.advance(1 / 60);
  }
  assert.ok(!renderer.isBusy(), '연출은 끝난다');
  // 감싸기 표시는 선 색과 관계없이 파랑이다.
  assert.ok(painted.colors.has(COLOR.mine));
});

test('새 상태와 덧그리기 · 감싸기에도 빨강은 쓰지 않는다', () => {
  const state = wrapScene();
  // 파쇄기의 눈은 원래 빨갛다. 빨강이 없는 구겨진 뭉치에 두 표시를 모두 붙여 본다.
  for (const enemy of state.enemies) enemy.type = 'crumple';
  const events = newEvents().filter((event) => event.type !== 'attack');
  const { canvas, painted } = installCanvas();
  const renderer = createRenderer(canvas);
  renderer.resize(1);
  renderer.consume(events, state, DEFAULT_SETTINGS);
  for (let frame = 0; frame < 4; frame += 1) {
    renderer.draw(state, 1, DEFAULT_SETTINGS);
    renderer.advance(0.05);
  }
  for (const red of REDS) {
    assert.ok(![...painted.colors].some((color) => color.startsWith(red)), red);
  }
});

test('오선지의 적과 그 점선(쉼표 · 착지 자리), 끊긴 선에는 빨강을 쓰지 않는다', () => {
  const state = emptyRun({ stage: 'staff' });
  state.enemies.push(
    ...join(foe('pair', -80, 60), foe('pair', 0, 0)),
    foe('note', -200, 0),
    foe('rest', 150, 0),
    foe('staccato', 0, 150, { landing: { x: 90, y: 150 } }),
  );
  const { canvas, painted } = installCanvas();
  const renderer = createRenderer(canvas);
  renderer.resize(1);
  const points = [{ x: -40, y: 0 }, state.player];
  renderer.consume([{ type: 'cut', x: 0, y: 0, points }], state, DEFAULT_SETTINGS);
  renderer.draw(state, 1, DEFAULT_SETTINGS);
  assert.ok(painted.colors.has(COLOR.inkSoft));
  for (const red of REDS) {
    assert.ok(![...painted.colors].some((color) => color.startsWith(red)), red);
  }
});

test('고른 선 색으로 선과 올가미 연출을 그린다. 어느 색도 빨강이 아니다', () => {
  for (const ink of INKS) {
    const { colors } = paint(everyWeapon(null), { ...DEFAULT_SETTINGS, ink: ink.id });
    assert.ok(colors.has(ink.color), ink.id);
    for (const red of REDS) {
      assert.ok(![...colors].some((color) => color.startsWith(red)), `${ink.id}: ${red}`);
    }
  }
});

test('예고 중인 것까지, 웅덩이는 쏟아진 잉크가 살아 있을 때만 닦을 수 있다고 두른다', () => {
  const marked = (bosses: Enemy[]) => {
    const state = emptyRun();
    const circle = { type: 'circle', radius: 40 } as const;
    state.hazards = [hazard('spill', 0, 0, circle, { attack: 'puddle', warn: 0.5 })];
    state.enemies = bosses;
    const { canvas, painted } = installCanvas();
    const pen = canvas.getContext('2d')!;
    const camera = { x: 0, y: 0 };
    const at = { pen, state, alpha: 1, clock: 0, camera, settings: DEFAULT_SETTINGS };
    drawWrapMarks(at as unknown as Scene);
    return painted.colors.has(COLOR.mine);
  };
  assert.ok(marked([foe('spill', 200, 0)]));
  assert.ok(!marked([]));
});

test('올가미는 6px까지만 흔들고, 덧그린 고리는 더 약하고, 더 큰 흔들림을 줄이지 않는다', () => {
  const points = ringPoints(0, 0, 80);
  const loop = (kills: number): GameEvent => ({
    type: 'loop',
    points,
    kills,
    hits: 0,
    absorbed: 0,
    erased: 0,
    pull: 20,
    pulled: [],
  });
  const echo = (kills: number): GameEvent => ({ type: 'echo', points, kills, hits: 0 });
  const shakeAfter = (event: GameEvent, before = 0) => {
    const fx = createEffects();
    fx.shake = before;
    consumeEvents(fx, [event], emptyRun(), DEFAULT_SETTINGS);
    return fx.shake;
  };
  assert.equal(LOOP_SHAKE, 6);
  assert.equal(shakeAfter(loop(100)), LOOP_SHAKE);
  assert.ok(shakeAfter(loop(1)) < shakeAfter(loop(5)));
  for (const kills of [1, 5, 100]) assert.ok(shakeAfter(echo(kills)) < shakeAfter(loop(kills)));
  assert.equal(shakeAfter(loop(5), 9), 9);
});

test('떠오르는 글자는 옅은 데서 진해지며 위로만 움직인다', () => {
  const label = { x: 0, y: 0, text: '14 지움', size: 40, color: COLOR.ink, age: 0, total: 1.2 };
  const poses = [0, 0.03, 0.06, 0.09, APPEAR_TIME].map((age) => labelPose({ ...label, age }));
  assert.ok(poses[0].alpha < 0.5);
  assert.equal(poses[4].alpha, 1);
  for (let index = 1; index < poses.length; index += 1) {
    assert.ok(poses[index].alpha > poses[index - 1].alpha);
    assert.ok(poses[index].rise > poses[index - 1].rise);
  }
  assert.ok(labelPose({ ...label, age: 1.19 }).alpha < 0.1);
});
