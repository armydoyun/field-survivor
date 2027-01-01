/** 낙서 상자와 문구 아이템: 놓이는 때와 자리, 감싸야 열림, 사탕 · 빗자루 · 수정액. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { BOX } from '../src/data/events.ts';
import { CANDY_HEAL, ELITE_ITEM_CHANCE } from '../src/data/items.ts';
import { PLAYER, TICK, VIEW } from '../src/data/rules.ts';
import { STAGES } from '../src/data/stages/index.ts';
import { tierRules } from '../src/data/tiers.ts';
import { addPickup } from '../src/sim/drops.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import type { GameState, ItemId, Point } from '../src/sim/types.ts';
import { RIGHT, STILL, emptyRun, hold, lasso, only } from './helpers.ts';

const seconds = (value: number) => Math.round(value / TICK);

/** 상자 하나가 밀려 있는 빈 판에서 한 틱 */
function boxed(config: Parameters<typeof emptyRun>[0] = {}): GameState {
  const state = emptyRun(config);
  state.director.boxesDue = 1;
  hold(state, STILL, 1);
  return state;
}

function put(state: GameState, id: ItemId, at: Point = state.player): void {
  addPickup(state, id, at.x, at.y, 0);
}

test('두 지면 모두 여섯 번, 보스전 사이사이에 상자가 예정되어 있다', () => {
  for (const { id, events } of STAGES) {
    const times = events.filter((event) => event.type === 'box').map((event) => event.at);
    assert.deepEqual(times, [90, 210, 390, 540, 690, 810], id);
    const state = emptyRun({ stage: id });
    state.time = 90 - TICK;
    state.director.nextEvent = events.findIndex((event) => event.type === 'box');
    const drops = only(hold(state, STILL, 2), 'box');
    assert.deepEqual([drops.length, drops[0].phase, state.boxes.length], [1, 'drop', 1], id);
  }
});

test('상자는 내 점 둘레의 타원 위, 화면 안에 놓인다', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const state = boxed({ seed });
    const [box] = state.boxes;
    const [dx, dy] = [box.x - state.player.x, box.y - state.player.y];
    const reach = Math.hypot(dx, dy / BOX.squash);
    assert.ok(reach > BOX.near - 1 && reach < BOX.far + 1, `${reach}`);
    assert.ok(Math.abs(dx) < VIEW.width / 2 && Math.abs(dy) < VIEW.height / 2);
  }
});

test('감싸야 열린다. 밟는 것으로는 아무 일이 없고, 열린 자리에 아이템이 남는다', () => {
  const state = boxed();
  const [box] = state.boxes;
  Object.assign(state.player, { x: box.x, y: box.y });
  hold(state, STILL, 5);
  assert.equal(state.boxes.length, 1);
  const events = lasso(state, box);
  assert.equal(state.boxes.length, 0);
  assert.equal(only(events, 'box')[0].phase, 'open');
  const [item, ...rest] = state.pickups;
  assert.equal(rest.length, 0, '감싼 고리가 아이템을 흡수하지 않는다');
  assert.ok(['candy', 'broom', 'whiteout'].includes(item.kind));
  assert.deepEqual([item.x, item.y], [box.x, box.y]);
});

test('상자를 비켜 간 고리로는 열리지 않는다', () => {
  const state = boxed();
  const [box] = state.boxes;
  lasso(state, { x: box.x + 200, y: box.y }, 60);
  assert.equal(state.boxes.length, 1);
});

test('덧그린 고리로도 열린다', () => {
  const state = boxed();
  const [{ x, y }] = state.boxes;
  const points = [
    { x: x - 50, y: y - 50 },
    { x: x + 50, y: y - 50 },
    { x: x + 50, y: y + 50 },
    { x: x - 50, y: y + 50 },
  ];
  state.echoes.push({ points, timer: TICK });
  hold(state, STILL, 1);
  assert.equal(state.boxes.length, 0);
  assert.equal(state.pickups.length, 1);
});

test('40초 안에 열지 않으면 지워진다', () => {
  const state = boxed();
  hold(state, STILL, seconds(BOX.life) - 2);
  assert.equal(state.boxes.length, 1);
  const events = hold(state, STILL, 4);
  assert.equal(only(events, 'box')[0].phase, 'gone');
  assert.equal(state.boxes.length, 0);
  assert.equal(state.pickups.length, 0);
});

test('보스가 살아 있으면 쓰러질 때까지 미룬다', () => {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  state.player.xpNeed = 1e9;
  const boss = spawnEnemy(state, 'crumple', 400, 0);
  state.director.boxesDue = 2;
  hold(state, STILL, seconds(1));
  assert.equal(state.boxes.length, 0);
  boss.hp = 0;
  boss.killer = 'loop';
  hold(state, STILL, 3);
  assert.equal(state.boxes.length, 2);
  assert.equal(state.director.boxesDue, 0);
});

test('정예를 지우면 도장 상자와 함께 가끔 아이템이 떨어진다', () => {
  let items = 0;
  const runs = 300;
  for (let seed = 1; seed <= runs; seed += 1) {
    const state = emptyRun({ seed });
    const enemy = spawnEnemy(state, 'dust', 300, 0);
    Object.assign(enemy, { rank: 'elite', hp: 0, killer: 'loop' });
    hold(state, STILL, 1);
    assert.equal(state.pickups.filter((pickup) => pickup.kind === 'chest').length, 1);
    items += state.pickups.filter((p) => ['candy', 'broom', 'whiteout'].includes(p.kind)).length;
  }
  assert.ok(Math.abs(items / runs - ELITE_ITEM_CHANCE) < 0.08, `${items}`);
});

test('아이템은 걸어가서 줍는다. 자석에 끌려오지 않고 올가미로도 흡수되지 않는다', () => {
  const state = emptyRun();
  put(state, 'candy', { x: state.player.x + 40, y: state.player.y });
  hold(state, STILL, seconds(1));
  assert.equal(state.pickups.length, 1);
  assert.equal(state.pickups[0].x, state.player.x + 40);
  lasso(state, state.pickups[0], 60);
  assert.equal(state.pickups.length, 1);
  Object.assign(state.player, { x: state.pickups[0].x - 30, y: state.pickups[0].y });
  hold(state, RIGHT, seconds(0.2));
  assert.equal(state.pickups.length, 0);
});

test('사탕은 회복 배율을 받아 체력을 채운다', () => {
  for (const tier of [0, 3]) {
    const state = emptyRun({ tier });
    state.player.hp = 10;
    put(state, 'candy');
    hold(state, STILL, 1);
    const healed = CANDY_HEAL * (1 + tierRules(tier).healing);
    assert.ok(Math.abs(state.player.hp - 10 - healed) < 0.2, `${tier}: ${state.player.hp}`);
    state.player.hp = state.player.maxHp - 1;
    put(state, 'candy');
    hold(state, STILL, 1);
    assert.equal(state.player.hp, state.player.maxHp);
  }
});

test('빗자루는 바닥의 경험치와 별을 모두 끌어온다. 도장 상자와 아이템은 그대로다', () => {
  const state = emptyRun();
  state.player.xpNeed = 1e9;
  addPickup(state, 'xp', 900, 0, 1);
  addPickup(state, 'star', -700, 500, 5);
  addPickup(state, 'chest', 300, 0, 0);
  put(state, 'candy', { x: -300, y: 0 });
  put(state, 'broom');
  hold(state, STILL, seconds(4));
  assert.deepEqual(state.pickups.map((pickup) => pickup.kind).sort(), ['candy', 'chest']);
  assert.equal(state.player.xp, 6);
});

test('수정액은 화면 안의 일반 적과 탄만 지운다. 경험치는 덤 없이 바닥에 떨어지고 처치에 센다', () => {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  const near = spawnEnemy(state, 'dust', 300, 100);
  const elite = spawnEnemy(state, 'dust', -300, 0);
  elite.rank = 'elite';
  const far = spawnEnemy(state, 'dust', VIEW.width, 0);
  const boss = spawnEnemy(state, 'crumple', 0, -250);
  const circle = { type: 'circle', radius: 6 } as const;
  const base = { owner: 'crumple', damage: 5, warn: 0, vx: 0, vy: 0, shape: circle } as const;
  addHazard(state, { ...base, attack: 'shot', x: 200, y: 200, life: 5, isBullet: true });
  addHazard(state, { ...base, attack: 'puddle', x: -200, y: 200, life: 5, isBullet: false });
  put(state, 'whiteout');
  const events = hold(state, STILL, 2);
  const alive = state.enemies.map((enemy) => enemy.id).sort();
  assert.deepEqual(alive, [elite.id, far.id, boss.id].sort());
  assert.equal(only(events, 'erase').length, 1);
  assert.equal(state.hazards.filter((hazard) => hazard.attack === 'puddle').length, 1);
  assert.equal(state.stats.kills, 1);
  assert.deepEqual(state.stats.damage, {});
  const [gem] = state.pickups;
  assert.equal(gem.value, near.xp);
  assert.ok(Math.hypot(gem.x - state.player.x, gem.y - state.player.y) > PLAYER.magnet);
});

test('상자가 놓인 판을 저장했다 이어도 남은 시간까지 그대로다', () => {
  const state = boxed();
  // 무한대는 JSON에 옮길 수 없다. 빈 판의 표시를 되돌린다.
  Object.assign(state.director, { debt: 0, nextEvent: 0 });
  state.enemies = [];
  const saved = decodeRun(encodeRun('a', 'b', state));
  assert.deepEqual(saved?.state?.boxes, state.boxes);
  assert.deepEqual(saved?.state?.director, state.director);
});
