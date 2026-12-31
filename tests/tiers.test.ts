/** 덧칠 5단계: 조건이 아래로 쌓인다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CRUMPLE, SHREDDER, SPILL } from '../src/data/bosses.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { LEVELING, LOOP, TICK } from '../src/data/rules.ts';
import { TIERS, tierRules } from '../src/data/tiers.ts';
import { WAVES } from '../src/data/stages/grid.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { earnedGold, loopBossDamage, loopCooldown, loopDamage } from '../src/sim/index.ts';
import { rollChoices } from '../src/sim/systems/choices.ts';
import { applyChoice } from '../src/sim/systems/progression.ts';
import type { GameState } from '../src/sim/types.ts';
import { STILL, emptyRun, hold, lasso, newRun, waitFor } from './helpers.ts';

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} ≠ ${expected}`);

/** 0단계와 그 단계의 값을 같은 방법으로 잰다. */
function compare(tier: number, measure: (state: GameState) => number): [number, number] {
  return [measure(emptyRun()), measure(emptyRun({ tier }))];
}

test('조건은 아래로 갈수록 쌓이고 0단계는 아무것도 없다', () => {
  assert.equal(TIERS.length, 5);
  assert.ok(Object.values(tierRules(0)).every((value) => value === 0));
  const top = tierRules(TIERS.length);
  for (const { rules } of TIERS) {
    for (const key of Object.keys(rules) as (keyof typeof top)[]) assert.notEqual(top[key], 0, key);
  }
});

test('1단계: 일반 적의 체력과 올가미 피해가 함께 커지고 보스는 그대로다', () => {
  const rate = 1 + tierRules(1).enemyHp;
  assert.ok(rate > 1);
  const [plain, coated] = compare(1, (state) => spawnEnemy(state, 'smudge', 500, 0).maxHp);
  near(coated, plain * rate);
  near(...compare(1, (state) => loopDamage(state) / rate ** state.config.tier));
  near(...compare(1, loopBossDamage));
  near(...compare(1, (state) => spawnEnemy(state, 'crumple', 500, 0).maxHp));
});

test('덧칠을 입혀도 적을 지우는 데 필요한 올가미 수는 그대로다', () => {
  for (const time of [0, 300, 900]) {
    for (const { id } of ENEMIES) {
      const share = (tier: number) => {
        const state = emptyRun({ tier });
        state.time = time;
        return loopDamage(state) / spawnEnemy(state, id, 0, 0).maxHp;
      };
      near(share(TIERS.length), share(0));
    }
  }
});

test('2단계: 초당 등장이 늘고 동시 상한은 그대로다', () => {
  const debt = (tier: number) => {
    const state = newRun({ tier });
    state.enemies = [];
    hold(state, STILL, 1);
    return state.director.debt;
  };
  near(debt(0), WAVES[0].rate * TICK);
  near(debt(2), WAVES[0].rate * (1 + tierRules(2).spawnRate) * TICK);
  const state = newRun({ tier: 2 });
  state.director.nextEvent = Infinity;
  state.player.invulnerable = Infinity;
  state.weapons = [];
  state.director.debt = WAVES[0].cap * 2;
  hold(state, STILL, 1);
  assert.equal(state.enemies.length, WAVES[0].cap);
});

test('3단계: 초당 회복과 회복 카드가 절반이 된다', () => {
  const rate = 1 + tierRules(3).healing;
  assert.ok(rate < 1);
  const regen = (tier: number) => {
    const state = emptyRun({ tier });
    applyChoice(state, { kind: 'passive', id: 'bandage', level: 1 });
    state.player.hp = 10;
    hold(state, STILL, 60);
    return state.player.hp - 10;
  };
  near(regen(3), regen(0) * rate);
  const card = (tier: number) => {
    const state = emptyRun({ tier });
    // 고를 것이 없으면 대체 선택지가 나온다.
    state.weapons = [];
    state.mods.count = 0;
    for (const id of ['lead', 'coffee', 'lens', 'shoes'] as const) {
      state.passives.push({ id, level: 5 });
    }
    for (const id of ['pencil', 'ruler', 'compass', 'tack'] as const) {
      state.weapons.push({ id, level: 5, evolution: 'A', cooldown: 0, memory: {} });
    }
    const heal = rollChoices(state).find((choice) => choice.kind === 'heal');
    assert.ok(heal);
    return heal.amount;
  };
  assert.equal(card(0), LEVELING.heal);
  assert.equal(card(3), LEVELING.heal * rate);
});

test('4단계: 보스의 패턴 간격이 줄어든다', () => {
  const rate = 1 + tierRules(4).bossInterval;
  assert.ok(rate < 1);
  for (const tier of [0, 4]) {
    const scale = tier === 0 ? 1 : rate;
    const state = emptyRun({ tier });
    state.player.invulnerable = Infinity;
    const spill = spawnEnemy(state, 'spill', 400, 0);
    const shredder = spawnEnemy(state, 'shredder', -500, 0);
    const crumple = spawnEnemy(state, 'crumple', 0, 300);
    hold(state, STILL, 1);
    near(crumple.timer, CRUMPLE.walk * scale - TICK);
    near(shredder.timer, SHREDDER.walk * scale - TICK);
    // 둘 다 다시 채워진 직후까지 기다린다. 채운 값에서 많아야 두 틱 줄어 있다.
    const refilled = () =>
      spill.memory.puddle > SPILL.puddleFirst && shredder.memory.blade > SHREDDER.bladeFirst;
    waitFor(state, refilled);
    for (const [left, full] of [
      [spill.memory.puddle, SPILL.puddleEvery * scale],
      [shredder.memory.blade, SHREDDER.bladeEvery * scale],
    ]) {
      assert.ok(left <= full + 1e-9 && left >= full - 2 * TICK - 1e-9, `${left} / ${full}`);
    }
  }
});

test('5단계: 올가미 재사용이 길어진다', () => {
  const extra = tierRules(5).loopCooldown;
  assert.ok(extra > 0);
  assert.equal(loopCooldown(emptyRun({ tier: 4 })), LOOP.cooldown);
  const state = emptyRun({ tier: 5 });
  assert.equal(loopCooldown(state), LOOP.cooldown + extra);
  lasso(state, { x: 0, y: 0 });
  assert.ok(state.trail.cooldown > LOOP.cooldown);
});

test('골드는 단계마다 더 받는다', () => {
  const gold = (tier: number) => {
    const state = emptyRun({ tier });
    state.stats.bonusGold = 1000;
    return earnedGold(state);
  };
  for (let tier = 0; tier <= TIERS.length; tier += 1) {
    assert.equal(gold(tier), Math.floor(1000 * (1 + tierRules(tier).gold)));
  }
});
