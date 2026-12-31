/** 보스를 감싸기: 펴기 · 닦기 · 종이 걸림. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHREDDER, SPILL, WRAP } from '../src/data/bosses.ts';
import { TICK } from '../src/data/rules.ts';
import { damageEnemy } from '../src/sim/damage.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import { loopBossDamage } from '../src/sim/index.ts';
import type { BossId, Enemy, GameState, Point } from '../src/sim/types.ts';
import { STILL, emptyRun, hold, lasso, only, waitFor } from './helpers.ts';

const ticks = (seconds: number) => Math.round(seconds / TICK);

function facing(id: BossId): { state: GameState; boss: Enemy } {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  return { state, boss: spawnEnemy(state, id, 300, 0) };
}

/** 보스가 스스로 그 순간에 이를 때까지 둔다. */
function opened(id: 'crumple' | 'shredder'): { state: GameState; boss: Enemy } {
  const { state, boss } = facing(id);
  waitFor(state, () => boss.wrap?.open === true);
  return { state, boss };
}

/** 가한 피해 가운데 실제로 들어간 양 */
function dealt(state: GameState, enemy: Enemy, amount: number): number {
  const before = enemy.hp;
  damageEnemy(state, enemy, amount, 'pencil');
  return before - enemy.hp;
}

function puddle(state: GameState, at: Point, warn = 0) {
  return addHazard(state, {
    owner: 'spill',
    attack: 'puddle',
    x: at.x,
    y: at.y,
    warn,
    shape: { type: 'circle', radius: SPILL.puddleRadius },
    damage: SPILL.puddleDamage,
    life: SPILL.puddleLife,
  });
}

test('구겨진 뭉치는 돌진을 마치고 멈춰 있을 때만 열린다', () => {
  const { state, boss } = facing('crumple');
  for (let tick = 0; tick < ticks(8); tick += 1) {
    hold(state, STILL, 1);
    assert.equal(boss.wrap?.open, boss.phase === 'rest', `${tick}: ${boss.phase}`);
  }
});

test('펴기: 감싸면 기절하고, 그 고리는 평소 피해이며 그 뒤로 더 아프다', () => {
  const { state, boss } = opened('crumple');
  const before = boss.hp;
  const events = lasso(state, boss);
  const [wrap] = only(events, 'wrap');
  assert.equal(wrap.wrap, 'unfold');
  assert.equal(wrap.target, boss.id);
  assert.equal(wrap.held, WRAP.unfold.hold);
  assert.equal(state.stats.wraps.unfold, 1);
  assert.ok(Math.abs(before - boss.hp - loopBossDamage(state)) < 1e-9);
  assert.equal(boss.wrap?.open, false);
  assert.equal(dealt(state, boss, 10), 10 * WRAP.unfold.damageRate);

  // 기절한 동안에는 움직이지도 공격하지도 않고, 몸에 닿아도 아프지 않다.
  const at = { x: boss.x, y: boss.y };
  Object.assign(state.player, at, { invulnerable: 0 });
  const stunned = hold(state, STILL, ticks(WRAP.unfold.hold) - 10);
  assert.equal(only(stunned, 'hurt').length, 0);
  assert.equal(only(stunned, 'attack').length, 0);
  assert.deepEqual({ x: boss.x, y: boss.y }, at);
  state.player.invulnerable = Infinity;
  hold(state, STILL, 20);
  assert.equal(boss.wrap?.held, 0);
  assert.equal(dealt(state, boss, 10), 10);
});

test('몸 일부만 고리에 든 보스는 다치기만 한다', () => {
  const { state, boss } = opened('crumple');
  const before = boss.hp;
  // 테두리가 몸을 가로지른다.
  const events = lasso(state, { x: boss.x + 60, y: boss.y });
  assert.ok(boss.hp < before);
  assert.equal(only(events, 'wrap').length, 0);
  assert.equal(boss.wrap?.held, 0);
});

test('걷는 보스는 감싸도 통하지 않는다', () => {
  const { state, boss } = facing('crumple');
  hold(state, STILL, 2);
  assert.equal(only(lasso(state, boss), 'wrap').length, 0);
});

test('같은 보스에게는 제한 시간에 한 번만 통한다', () => {
  const { state, boss } = opened('crumple');
  lasso(state, boss);
  const wrapped = state.time;
  waitFor(state, () => boss.phase === 'rest' && boss.wrap?.held === 0);
  waitFor(state, () => boss.wrap?.open === true);
  assert.ok(state.time - wrapped >= WRAP.cooldown - 0.1, `${state.time - wrapped}`);
  assert.equal(only(lasso(state, boss), 'wrap').length, 1);
  assert.equal(state.stats.wraps.unfold, 2);
});

test('종이 걸림: 빨아들이는 파쇄기를 감싸면 멈추고 끌어당기기와 칼날이 그친다', () => {
  const { state, boss } = opened('shredder');
  assert.equal(boss.pose, 'suck');
  const [wrap] = only(lasso(state, boss), 'wrap');
  assert.equal(wrap.wrap, 'jam');
  assert.equal(boss.pose, undefined);
  assert.equal(state.stats.wraps.jam, 1);
  assert.equal(dealt(state, boss, 10), 10 * WRAP.jam.damageRate);
  state.hazards = [];
  const at = { x: state.player.x, y: state.player.y };
  const events = hold(state, STILL, ticks(WRAP.jam.hold) - 10);
  assert.deepEqual({ x: state.player.x, y: state.player.y }, at);
  assert.equal(only(events, 'attack').length, 0);
  // 풀리면 숨을 고르고 다시 걷는다.
  hold(state, STILL, ticks(SHREDDER.rest) + 20);
  assert.equal(boss.phase, 'move');
});

test('닦기: 고리 안의 웅덩이만 지워지고 보스가 최대 체력의 비율만큼 다친다', () => {
  const { state, boss } = facing('spill');
  boss.x = boss.px = 900;
  const inside = puddle(state, { x: 0, y: 0 });
  const across = puddle(state, { x: 90, y: 0 });
  const [wrap, ...rest] = only(lasso(state, { x: 0, y: 0 }), 'wrap');
  assert.equal(rest.length, 0);
  assert.deepEqual(
    [wrap.wrap, wrap.boss, wrap.held, wrap.x, wrap.y, wrap.radius],
    ['wipe', 'spill', 0, inside.x, inside.y, SPILL.puddleRadius],
  );
  assert.deepEqual(
    state.hazards.filter((hazard) => hazard.attack === 'puddle').map((hazard) => hazard.id),
    [across.id],
  );
  assert.ok(Math.abs(boss.maxHp - boss.hp - boss.maxHp * WRAP.wipe.bossHp) < 1e-9);
  assert.equal(state.stats.damage.loop, boss.maxHp - boss.hp);
  assert.equal(state.stats.wraps.wipe, 1);
});

test('닦기에는 제한 시간이 없고 예고 중인 웅덩이도 닦인다', () => {
  const { state, boss } = facing('spill');
  boss.x = boss.px = 900;
  puddle(state, { x: 0, y: 0 });
  lasso(state, { x: 0, y: 0 });
  puddle(state, { x: 0, y: 0 }, SPILL.puddleWarn);
  assert.equal(only(lasso(state, { x: 0, y: 0 }), 'wrap').length, 1);
  assert.equal(state.stats.wraps.wipe, 2);
  // 쏟아진 잉크 자신은 감싸도 멈추지 않는다.
  assert.equal(boss.wrap?.open, false);
});

test('닦아서 보스가 쓰러지면 처치로 친다', () => {
  const { state, boss } = facing('spill');
  boss.x = boss.px = 900;
  boss.hp = 1;
  puddle(state, { x: 0, y: 0 });
  lasso(state, { x: 0, y: 0 });
  assert.deepEqual(state.stats.bosses, ['spill']);
});
