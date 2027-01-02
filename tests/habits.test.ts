import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HUSH, NEAT } from '../src/data/habits.ts';
import { enemyData } from '../src/data/enemies.ts';
import { LASSO } from '../src/data/lasso.ts';
import { LOOP, RULES_VERSION } from '../src/data/rules.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { consumeEvents } from '../src/render/effect-events.ts';
import { advanceEffects, createEffects } from '../src/render/effects.ts';
import { createRenderer } from '../src/render/index.ts';
import { addPickup } from '../src/sim/drops.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import { roundness } from '../src/sim/geometry.ts';
import { isHushed } from '../src/sim/index.ts';
import { computeMods } from '../src/sim/mods.ts';
import type { CharacterId, Enemy, GameEvent, GameState, Input, Point } from '../src/sim/types.ts';
import { installCanvas } from './canvas.ts';
import { STILL, draw, emptyRun, hold, lasso, only } from './helpers.ts';

/** 키보드의 여덟 방향을 같은 길이로 차례로. 서 있던 자리에서 시작해 거기로 돌아온다. */
const OCTAGON: [Input, number][] = [
  [{ x: 1, y: 0 }, 65],
  [{ x: 1, y: 1 }, 65],
  [{ x: 0, y: 1 }, 65],
  [{ x: -1, y: 1 }, 65],
  [{ x: -1, y: 0 }, 65],
  [{ x: -1, y: -1 }, 65],
  [{ x: 0, y: -1 }, 65],
  [{ x: 1, y: -1 }, 65],
];
const SQUARE: [Input, number][] = [OCTAGON[0], OCTAGON[2], OCTAGON[4], OCTAGON[6]].map(
  ([input]) => [input, 125],
);
/** 위 팔각형의 가운데와, 변까지의 거리 */
const CENTER = { x: 32, y: 78 };
const INNER = 78;
/** 그은 고리의 바깥, 키운 고리의 안쪽(가운데에서 오른쪽) */
const OUTSIDE: Point = { x: CENTER.x + INNER * 1.25, y: CENTER.y };

function ring(count: number, radius: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}

function runAs(characterId: CharacterId): GameState {
  const state = emptyRun({ characterId });
  state.mods.trail = 0;
  return state;
}

/** 움직이지 않는 적 */
function still(state: GameState, { x, y }: Point): Enemy {
  const enemy = spawnEnemy(state, 'dust', x, y);
  enemy.stun = Infinity;
  return enemy;
}

test('둥근 정도: 원과 팔각형은 되고 네모는 안 된다', () => {
  assert.ok(roundness(ring(64, 100)) > 0.99);
  assert.ok(roundness(ring(8, 100)) >= NEAT.roundness);
  const square = ring(4, 100);
  assert.ok(roundness(square) < NEAT.roundness);
});

test('제도사: 키보드로 그은 팔각형과 둥근 고리는 반듯하고 네모는 아니다', () => {
  const circle: [Input, number][] = ring(36, 1).map(({ x, y }) => [{ x: -y, y: x }, 14]);
  for (const [path, neat] of [
    [OCTAGON, 1],
    [circle, 1],
    [SQUARE, 0],
  ] as const) {
    const events = draw(runAs('drafter'), path);
    assert.equal(only(events, 'loop').length, 1);
    assert.equal(only(events, 'neat').length, neat);
  }
});

test('반듯: 바깥까지 지우고 올가미 처치와 똑같이 센다', () => {
  const state = runAs('drafter');
  const foes = Array.from({ length: LOOP.starKills }, (_, index) =>
    still(state, { x: OUTSIDE.x, y: OUTSIDE.y + (index - 2) * 8 }),
  );
  for (const foe of foes) foe.xp = 2;
  const events = draw(state, OCTAGON);
  const [loop] = only(events, 'loop');
  assert.equal(loop.kills, foes.length);
  assert.equal(only(events, 'kill').length, foes.length);
  // 지운 적의 경험치(×1.5)는 바로 들어오고 별이 난다.
  assert.equal(loop.absorbed, foes.length + 1);
  assert.equal(state.stats.loopKills, foes.length);
});

test('반듯은 제도사만: 서기의 같은 고리는 바깥을 지우지 않는다', () => {
  const state = runAs('clerk');
  // 서기에게도 조여들기는 있으므로, 그 거리까지 넘어선 자리에 둔다.
  const clear = INNER + enemyData('dust').radius + LASSO.levels[0].pull + 8;
  const foe = still(state, { x: CENTER.x + clear, y: CENTER.y });
  const events = draw(state, OCTAGON);
  assert.equal(only(events, 'neat').length, 0);
  assert.ok(foe.hp > 0);
});

test('반듯: 적 탄은 바깥까지 지우지만, 바닥의 경험치와 상자는 그은 고리만', () => {
  const state = runAs('drafter');
  // 걸어가며 끌어먹지 않게 흡수 반경을 없앤다.
  state.mods.magnetRate = -1;
  const bullet = { owner: 'pin', shape: { type: 'circle', radius: 5 }, damage: 1 } as const;
  addHazard(state, { ...bullet, ...OUTSIDE, life: 99, isBullet: true });
  addPickup(state, 'xp', OUTSIDE.x, OUTSIDE.y, 2);
  state.boxes.push({ id: state.nextId++, x: OUTSIDE.x, y: OUTSIDE.y, left: 99 });
  const [loop] = only(draw(state, OCTAGON), 'loop');
  assert.equal(loop.erased, 1);
  assert.equal(loop.absorbed, 0);
  assert.equal(state.pickups.length, 1);
  assert.equal(state.boxes.length, 1);
});

/** 덧그리기를 가진 판 */
function echoing(characterId: CharacterId): GameState {
  const state = runAs(characterId);
  state.passives = [{ id: 'echo', level: 3 }];
  state.mods = { ...computeMods(state.config, state.passives), trail: 0 };
  return state;
}

test('덧그린 고리는 버릇을 일으키지 않는다', () => {
  for (const characterId of ['drafter', 'librarian'] as const) {
    const state = echoing(characterId);
    draw(state, OCTAGON);
    // 고리가 닫힌 뒤에 온 적. 덧그린 고리만 이들을 본다.
    const outside = still(state, OUTSIDE);
    const near = spawnEnemy(state, 'dust', CENTER.x + INNER + HUSH.reach - 10, CENTER.y);
    const events = hold(state, STILL, 60);
    assert.equal(only(events, 'echo').length, 1, characterId);
    assert.equal(only(events, 'neat').length + only(events, 'hush').length, 0);
    assert.ok(outside.hp > 0);
    assert.ok(!isHushed(near, state.time));
  }
});

/** 사서의 선(600px)으로 닫히는 네모의 반 변 */
const HALF = 70;

/** 올가미로는 안 지워지는 적 */
function tough(state: GameState, x: number, y: number, type: 'dust' | 'pin' = 'dust'): Enemy {
  const enemy = spawnEnemy(state, type, x, y);
  enemy.hp = enemy.maxHp = 1e9;
  return enemy;
}

test('정숙: 안에서 살아남은 적과 둘레의 적이 멈춘다. 먼 적과 보스는 아니다', () => {
  const state = runAs('librarian');
  const inside = tough(state, 0, 0);
  const near = tough(state, HALF + HUSH.reach - 10, 0);
  const far = tough(state, HALF + HUSH.reach + 60, 0);
  const elite = tough(state, 0, -HALF - HUSH.reach + 20);
  elite.rank = 'elite';
  const boss = spawnEnemy(state, 'crumple', 100, 100);
  const events = lasso(state, { x: 0, y: 0 }, HALF);
  assert.equal(only(events, 'hush').length, 1);
  const { time } = state;
  for (const enemy of [inside, near, elite]) assert.ok(isHushed(enemy, time));
  for (const enemy of [far, boss]) assert.ok(!isHushed(enemy, time));

  const before = [near.x, far.x];
  hold(state, STILL, 30);
  assert.equal(near.x, before[0]);
  assert.notEqual(far.x, before[1]);
});

test('정숙: 멈춘 적은 닿아도 아프지 않고, 시간이 지나면 다시 걷는다', () => {
  const state = runAs('librarian');
  const foe = tough(state, 0, 0);
  lasso(state, { x: 0, y: 0 }, HALF);
  Object.assign(foe, { x: state.player.x, y: state.player.y });
  state.player.invulnerable = 0;
  const events = hold(state, STILL, Math.round((HUSH.hold - 0.3) * 60));
  assert.equal(only(events, 'hurt').length, 0);
  const later = hold(state, STILL, 60);
  assert.ok(only(later, 'hurt').length > 0);
  assert.ok(!isHushed(foe, state.time));
});

test('정숙: 같은 적은 한동안 다시 멈추지 않는다', () => {
  const state = runAs('librarian');
  const foe = tough(state, 0, 0);
  state.player.invulnerable = Infinity;
  const close = () => {
    Object.assign(foe, { x: 0, y: 0 });
    lasso(state, { x: 0, y: 0 }, HALF);
  };
  close();
  hold(state, STILL, Math.round((HUSH.hold + 0.5) * 60));
  close();
  assert.ok(!isHushed(foe, state.time));
  hold(state, STILL, Math.round(HUSH.again * 60));
  close();
  assert.ok(isHushed(foe, state.time));
});

test('정숙: 멈춘 압정병은 쏘지 않고, 한쪽이 멈춘 쌍음표의 보는 아프지 않다', () => {
  const state = runAs('librarian');
  const shooter = tough(state, 150, 0, 'pin');
  shooter.memory.aimed = 1;
  lasso(state, { x: 0, y: 0 }, HALF);
  assert.ok(isHushed(shooter, state.time));
  state.hazards = [];
  hold(state, STILL, 60);
  assert.equal(state.hazards.length, 0);

  const [left, right] = [tough(state, -40, 0), tough(state, 40, 0)];
  for (const [head, mate] of [
    [left, right],
    [right, left],
  ]) {
    head.type = 'pair';
    head.mate = mate.id;
    head.memory.side = head.x < 0 ? -1 : 1;
  }
  left.memory.hushed = state.time + 1;
  Object.assign(state.player, { x: 0, y: -20, invulnerable: 0 });
  assert.equal(only(hold(state, STILL, 1), 'hurt').length, 0);
});

test('버릇의 연출(반듯 · 쉿)과 멈춘 적을 그리고, 연출은 끝난다', () => {
  const state = runAs('librarian');
  const enemy = tough(state, 40, 0);
  enemy.memory.hushed = state.time + 1;
  const points = ring(36, 90);
  const events: GameEvent[] = [
    { type: 'neat', points: ring(36, 90 * NEAT.scale), drawn: points },
    { type: 'hush', points, x: 0, y: 0 },
  ];
  const fx = createEffects();
  consumeEvents(fx, events, state, DEFAULT_SETTINGS);
  assert.deepEqual(
    fx.labels.map((label) => label.text),
    ['반듯!', '쉿'],
  );
  const renderer = createRenderer(installCanvas().canvas);
  renderer.resize(1);
  renderer.consume(events, state, DEFAULT_SETTINGS);
  renderer.draw(state, 1, DEFAULT_SETTINGS);
  for (let frame = 0; frame < 90; frame += 1) advanceEffects(fx, 1 / 60);
  assert.equal(fx.habits.length, 0);
});

test('반듯!은 몇 지움보다 아래에, 둘레 바깥에 뜬다', () => {
  // 손글씨 한 줄의 위아래 절반(형광펜까지). 글자 크기의 이만큼이면 넉넉하다.
  const half = 0.6;
  for (const radius of [40, 60, 150]) {
    for (const kills of [4, 30]) {
      for (const reducedEffects of [false, true]) {
        const drawn = ring(64, radius);
        const points = ring(64, radius * NEAT.scale);
        const loop = { type: 'loop', points: drawn, kills, hits: kills } as const;
        const fx = createEffects();
        const settings = { ...DEFAULT_SETTINGS, reducedEffects };
        const events: GameEvent[] = [
          { type: 'neat', points, drawn },
          { ...loop, absorbed: 0, erased: 0, pull: 20, pulled: [] },
        ];
        consumeEvents(fx, events, runAs('drafter'), settings);
        const [word, count] = fx.labels;
        assert.equal(word.text, '반듯!');
        assert.ok(word.y - word.size * half > count.y + count.size * half, `${radius} ${kills}`);
        assert.ok(word.x > Math.sqrt((radius * NEAT.scale) ** 2 - word.y ** 2));
      }
    }
  }
});

test('버릇이 생겨 규칙의 판이 올랐다', () => {
  assert.ok(RULES_VERSION >= 11);
});
