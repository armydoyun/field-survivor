/** 올가미 레벨: 카드에 섞여 나오고, 거리와 선이 자라며, 완성 둘 가운데 하나를 고른다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LASSO, LASSO_MAX, LOOP_FORMS } from '../src/data/lasso.ts';
import { LEVELING, LOOP, PICKUP } from '../src/data/rules.ts';
import { addPickup } from '../src/sim/drops.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { loopPull, splashDamage } from '../src/sim/index.ts';
import { rollChoices } from '../src/sim/systems/choices.ts';
import { openChest } from '../src/sim/systems/chest.ts';
import { closeLoop } from '../src/sim/systems/lasso.ts';
import { applyChoice } from '../src/sim/systems/progression.ts';
import type { GameState, Point } from '../src/sim/types.ts';
import { emptyRun, hurt, only, target } from './helpers.ts';

const SQUARE: Point[] = [
  { x: 220, y: -80 },
  { x: 380, y: -80 },
  { x: 380, y: 80 },
  { x: 220, y: 80 },
];
const EDGE = 380;

function ranked(level: number, form: 'swirl' | 'splash' | '' = ''): GameState {
  const state = emptyRun();
  applyChoice(state, { kind: 'lasso', level, form });
  return state;
}

const cards = (state: GameState) => rollChoices(state).filter((choice) => choice.kind === 'lasso');

test('레벨마다 조이는 거리와 선 길이가 자라고 도구 · 무기 칸은 그대로다', () => {
  LASSO.levels.forEach(({ pull, trail }, index) => {
    const state = ranked(index + 1);
    assert.equal(loopPull(state), pull);
    assert.equal(state.trail.maxLength, LOOP.length * (1 + state.mods.trail + trail));
    assert.equal(state.passives.length + state.weapons.length, 0);
  });
  assert.equal(loopPull(ranked(LASSO_MAX, 'swirl')), LOOP_FORMS.swirl.pull);
  assert.equal(loopPull(ranked(LASSO_MAX, 'splash')), LASSO.levels.at(-1)!.pull);
});

test('카드에는 다음 레벨이 섞여 나오고, 완성 직전에는 두 갈래가 함께 맨 앞에 온다', () => {
  const state = emptyRun();
  const seen = new Set<number>();
  for (let roll = 0; roll < 200; roll += 1) cards(state).forEach(({ level }) => seen.add(level));
  assert.deepEqual([...seen], [2]);
  const ready = ranked(LASSO.levels.length);
  assert.deepEqual(
    rollChoices(ready)
      .slice(0, 2)
      .map((choice) => choice.kind === 'lasso' && choice.form),
    ['swirl', 'splash'],
  );
  assert.equal(rollChoices(ready).length, LEVELING.choices);
  assert.equal(cards(ranked(LASSO_MAX, 'swirl')).length, 0);
});

test('도장 상자는 올가미를 올리지 않는다', () => {
  const state = emptyRun();
  state.weapons = [];
  openChest(state);
  assert.equal(state.lasso.level, 1);
});

test('소용돌이는 조이는 거리 안 바닥의 경험치를 끌어온다', () => {
  const state = ranked(LASSO_MAX, 'swirl');
  const near = addPickup(state, 'xp', EDGE + LOOP_FORMS.swirl.pull - 1, 0, 1);
  const far = addPickup(state, 'xp', EDGE + LOOP_FORMS.swirl.pull + 20, 0, 1);
  closeLoop(state, SQUARE);
  assert.equal(near.pull, PICKUP.pullSpeed);
  assert.equal(far.pull, 0);
});

test('잉크 튐은 지운 자리 옆의 적을 한 번 해치고 보스는 두며, 튄 것은 다시 튀지 않는다', () => {
  const state = ranked(LASSO_MAX, 'splash');
  spawnEnemy(state, 'dust', EDGE - 1, 0);
  // 고리 밖이고 조이는 거리도 넘지만 얼룩은 닿는 자리
  const beside = target(state, EDGE + LOOP_FORMS.splash.radius, 0);
  const apart = target(state, EDGE + LOOP_FORMS.splash.radius * 2 + 20, 0);
  const boss = spawnEnemy(state, 'crumple', EDGE + 70, 0);
  closeLoop(state, SQUARE);
  assert.ok(Math.abs(beside.maxHp - beside.hp - splashDamage(state)) < 1e-6);
  assert.ok(!hurt(apart) && !hurt(boss));
  assert.equal(only(state.events, 'splash').length, 1);
  assert.equal(state.stats.loopKills, 1);
});
