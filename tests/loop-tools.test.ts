/** 올가미 도구 3종: 풀 · 덧그리기 · 압지. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passiveBonus, passiveData } from '../src/data/passives.ts';
import { LOOP, TICK } from '../src/data/rules.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import { loopCooldown, loopDamage } from '../src/sim/index.ts';
import { applyChoice } from '../src/sim/systems/progression.ts';
import type { GameState, PassiveId } from '../src/sim/types.ts';
import { RIGHT, STILL, draw, emptyRun, hold, lasso, only, travel, waitFor } from './helpers.ts';

const ticks = (seconds: number) => Math.round(seconds / TICK);

function equipped(id: PassiveId, level: number): GameState {
  const state = emptyRun();
  applyChoice(state, { kind: 'passive', id, level });
  return state;
}

/** 선 위나 밖에서 한 틱 동안 걸은 거리 */
function stride(state: GameState, type: 'dust' | 'crumple', y: number): number {
  travel(state, RIGHT, 300);
  const enemy = spawnEnemy(state, type, state.player.x - 150, y);
  const from = { x: enemy.x, y: enemy.y };
  hold(state, STILL, 1);
  return Math.hypot(enemy.x - from.x, enemy.y - from.y) / (enemy.speed * TICK);
}

test('풀: 내 선에 닿은 적만 레벨만큼 느려진다. 보스는 빼고', () => {
  const data = passiveData('glue');
  for (let level = 1; level <= data.maxLevel; level += 1) {
    const slow = passiveBonus(data, level).inkSlow ?? 0;
    assert.ok(slow < 0);
    assert.ok(Math.abs(stride(equipped('glue', level), 'dust', 0) - (1 + slow)) < 1e-6);
    assert.ok(Math.abs(stride(equipped('glue', level), 'dust', 100) - 1) < 1e-6);
  }
  assert.ok(Math.abs(stride(emptyRun(), 'dust', 0) - 1) < 1e-6);
  assert.ok(Math.abs(stride(equipped('glue', 1), 'crumple', 0) - 1) < 1e-6);
});

/** 고리를 닫은 뒤 그 안에 적을 놓는다. 덧그린 고리만 맞는다. */
function after(state: GameState, count: number, hp: number) {
  lasso(state, { x: 0, y: 0 });
  return Array.from({ length: count }, (_, index) => {
    const enemy = spawnEnemy(state, 'dust', index * 14 - 40, 0);
    return Object.assign(enemy, { stun: Infinity, hp, maxHp: hp });
  });
}

test('덧그리기: 잠시 뒤 같은 모양이 한 번 더 그어지고 레벨만큼의 피해를 준다', () => {
  const data = passiveData('echo');
  for (let level = 1; level <= data.maxLevel; level += 1) {
    const state = equipped('echo', level);
    const [enemy] = after(state, 1, 1e6);
    assert.equal(state.echoes.length, 1);
    assert.equal(only(hold(state, STILL, ticks(LOOP.echoDelay) - 6), 'echo').length, 0);
    // 피해는 그어지는 순간의 시각으로 정해지므로 그 틱에서 멈춘다.
    waitFor(state, () => enemy.hp < enemy.maxHp);
    const [echo] = only(state.events, 'echo');
    assert.equal(echo.hits, 1);
    assert.ok(state.time < LOOP.echoDelay + 8 * TICK);
    assert.equal(state.echoes.length, 0);
    const rate = passiveBonus(data, level).echo ?? 0;
    assert.ok(Math.abs(enemy.maxHp - enemy.hp - loopDamage(state) * rate) < 1e-6);
    assert.ok(Math.abs((state.stats.damage.echo ?? 0) - (enemy.maxHp - enemy.hp)) < 1e-6);
  }
});

test('덧그린 고리는 처치는 하지만 흡수 · 별 · 탄 지우기 · 무적을 주지 않는다', () => {
  const state = equipped('echo', 1);
  const enemies = after(state, LOOP.starKills + 1, 1);
  const bullet = addHazard(state, {
    owner: 'pin',
    x: 0,
    y: 40,
    shape: { type: 'circle', radius: 5 },
    damage: 1,
    life: 10,
    isBullet: true,
  });
  // 처음 고리의 무적이 남아 있으면 덧그린 고리가 늘렸는지 알 수 없다.
  state.player.invulnerable = 0;
  const events = hold(state, STILL, ticks(LOOP.echoDelay) + 2);
  const [echo] = only(events, 'echo');
  assert.equal(echo.kills, enemies.length);
  assert.equal(only(events, 'loop').length, 0);
  assert.equal(state.player.invulnerable, 0);
  assert.ok(state.hazards.some((hazard) => hazard.id === bullet.id));
  assert.ok(state.pickups.every((pickup) => pickup.kind === 'xp' && !pickup.absorbed));
  assert.equal(
    state.pickups.reduce((sum, pickup) => sum + pickup.value, 0),
    enemies.reduce((sum, enemy) => sum + enemy.xp, 0),
  );
  assert.equal(state.stats.loops, 1);
  assert.equal(state.stats.loopKills, enemies.length);
});

test('덧그린 고리는 열린 보스를 다치게 해도 감싼 것으로 치지 않는다', () => {
  const state = equipped('echo', 1);
  lasso(state, { x: 0, y: 0 });
  const boss = spawnEnemy(state, 'crumple', 0, 0);
  boss.stun = Infinity;
  if (boss.wrap) boss.wrap.open = true;
  const events = hold(state, STILL, ticks(LOOP.echoDelay) + 2);
  assert.ok(boss.hp < boss.maxHp);
  assert.equal(only(events, 'wrap').length, 0);
});

test('덧그리기가 없으면 덧그리지 않는다', () => {
  const state = emptyRun();
  after(state, 1, 1e6);
  assert.equal(state.echoes.length, 0);
});

test('압지: 올가미를 레벨만큼 빨리 다시 쓴다', () => {
  const data = passiveData('blotter');
  assert.equal(loopCooldown(emptyRun()), LOOP.cooldown);
  for (let level = 1; level <= data.maxLevel; level += 1) {
    const state = equipped('blotter', level);
    const expected = LOOP.cooldown + (passiveBonus(data, level).loopCooldown ?? 0);
    assert.equal(loopCooldown(state), expected);
    lasso(state, { x: 0, y: 0 });
    assert.ok(Math.abs(state.trail.cooldown - expected) <= 4 * TICK, `${state.trail.cooldown}`);
  }
});

test('압지를 쓰면 그 시간이 지난 뒤 바로 다음 고리가 닫힌다', () => {
  const state = equipped('blotter', passiveData('blotter').maxLevel);
  lasso(state, { x: 0, y: 0 });
  hold(state, STILL, ticks(loopCooldown(state)));
  assert.equal(state.trail.cooldown, 0);
  const sides = draw(state, [
    [RIGHT, 125],
    [{ x: 0, y: 1 }, 125],
    [{ x: -1, y: 0 }, 125],
    [{ x: 0, y: -1 }, 140],
  ]);
  assert.equal(only(sides, 'loop').length, 1);
});
