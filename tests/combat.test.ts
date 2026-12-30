import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLIP, ENEMIES } from '../src/data/enemies.ts';
import { PASSIVES } from '../src/data/passives.ts';
import { WAVES } from '../src/data/waves.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { addHazard, spawnEnemy } from '../src/sim/context.ts';
import { ENEMY_DEFS } from '../src/sim/enemies/index.ts';
import { weaponStats } from '../src/sim/index.ts';
import { computeMods } from '../src/sim/mods.ts';
import { newWeapon } from '../src/sim/state.ts';
import { currentWave } from '../src/sim/systems/spawn.ts';
import type { Enemy, GameState, WeaponId } from '../src/sim/types.ts';
import { WEAPON_DEFS } from '../src/sim/weapons/index.ts';
import { LEFT, RIGHT, STILL, emptyRun, hold, newRun, only } from './helpers.ts';

function armed(id: WeaponId, level: number): GameState {
  const state = emptyRun();
  state.weapons = [{ ...newWeapon(id), level }];
  return state;
}

/** 움직이지 않고 죽지도 않는 과녁 */
function target(state: GameState, x: number, y: number): Enemy {
  const enemy = spawnEnemy(state, 'dust', x, y);
  Object.assign(enemy, { stun: Infinity, hp: 1000, maxHp: 1000, heavy: true });
  return enemy;
}

test('데이터와 동작이 빠짐없이 짝을 이룬다', () => {
  const ids = (list: readonly { id: string }[]) => list.map((item) => item.id).sort();
  assert.deepEqual(ids(WEAPONS), ids(WEAPON_DEFS));
  assert.deepEqual(ids(ENEMIES), ids(ENEMY_DEFS));
  assert.ok(WEAPONS.every((weapon) => weapon.levels.length === 5));
  for (const wave of WAVES) {
    assert.ok(wave.enemies.every((entry) => ENEMIES.some((enemy) => enemy.id === entry.id)));
  }
  assert.ok(WAVES.every((wave, index) => index === 0 || wave.from > WAVES[index - 1].from));
});

test('연필은 사거리 안의 가장 가까운 적을 맞힌다', () => {
  const state = armed('pencil', 1);
  const far = target(state, 300, 0);
  const near = target(state, 0, 150);
  const beyond = target(state, -600, 0);
  hold(state, STILL, 40);
  assert.equal(near.hp, 990);
  assert.equal(far.hp, 1000);
  assert.equal(beyond.hp, 1000);
});

test('연필 Lv3은 두 적에게 나눠 쏘고 Lv5는 한 적을 더 뚫는다', () => {
  const pair = armed('pencil', 3);
  const [up, down] = [target(pair, 0, -120), target(pair, 0, 140)];
  hold(pair, STILL, 30);
  assert.ok(up.hp < 1000 && down.hp < 1000);

  const line = armed('pencil', 5);
  line.mods.count = -1;
  const row = [80, 130, 180].map((x) => target(line, x, 0));
  hold(line, STILL, 30);
  assert.deepEqual(
    row.map((enemy) => enemy.hp < 1000),
    [true, true, false],
  );
});

test('자는 이동 방향만 때리고, 멈추면 마지막 방향을 쓴다', () => {
  const state = armed('ruler', 1);
  hold(state, LEFT, 2);
  const [left, right] = [target(state, -60, 0), target(state, 60, 0)];
  state.weapons[0].cooldown = 0;
  hold(state, STILL, 1);
  assert.equal(left.hp, 986);
  assert.equal(right.hp, 1000);
});

test('자 Lv5는 앞뒤를 모두 때린다', () => {
  const state = armed('ruler', 5);
  const both = [target(state, -60, 0), target(state, 60, 0)];
  hold(state, STILL, 1);
  assert.ok(both.every((enemy) => enemy.hp < 1000));
});

test('도구는 무기 피해와 주기를 데이터만큼 바꾼다', () => {
  const config = newRun().config;
  const mods = computeMods(config, [
    { id: 'lead', level: 3 },
    { id: 'coffee', level: 5 },
  ]);
  const stats = weaponStats(newWeapon('pencil'), mods);
  assert.ok(Math.abs(stats.damage - 13) < 1e-9);
  assert.ok(Math.abs(stats.interval - 0.8 * 0.65) < 1e-9);
  assert.ok(PASSIVES.every((passive) => passive.maxLevel > 0));
});

test('클립은 0.8초 예고한 뒤 그 방향으로 곧게 돌진한다', () => {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  const enemy = spawnEnemy(state, 'clip', CLIP.triggerRange - 1, 0);
  hold(state, STILL, 1);
  assert.equal(enemy.phase, 'windup');
  const { x } = enemy;
  // 예고하는 동안 플레이어가 비켜도 방향은 바뀌지 않는다.
  hold(state, { x: 0, y: 1 }, 47);
  assert.equal(enemy.x, x);
  assert.ok(enemy.warning && enemy.warning.progress > 0.9);
  hold(state, STILL, 30);
  assert.equal(enemy.phase, 'act');
  assert.equal(enemy.warning, null);
  assert.ok(enemy.x < x - 80 && Math.abs(enemy.y) < 1e-6);
});

test('적의 체력과 피해는 시간에 따라 커진다', () => {
  const state = emptyRun();
  state.time = 600;
  const enemy = spawnEnemy(state, 'dust', 500, 0);
  assert.ok(Math.abs(enemy.maxHp - 8 * (1 + 1.5 + 3)) < 1e-9);
  assert.ok(Math.abs(enemy.damage - 8 * 1.4) < 1e-9);
});

test('등장은 정해진 양과 상한을 지키고 화면 밖에서 시작한다', () => {
  const state = newRun();
  state.weapons = [];
  state.player.invulnerable = Infinity;
  hold(state, STILL, 1);
  for (let tick = 0; tick < 60 * 10; tick += 1) {
    const known = new Set(state.enemies.map((enemy) => enemy.id));
    hold(state, STILL, 1);
    for (const enemy of state.enemies.filter((item) => !known.has(item.id))) {
      assert.ok(Math.abs(enemy.x) > 640 || Math.abs(enemy.y) > 360);
    }
  }
  assert.ok(Math.abs(state.enemies.length - 10) <= 1);
  hold(state, STILL, 60 * 45);
  assert.equal(state.enemies.length, 30);
  assert.deepEqual(
    [0, 59, 60, 179, 180, 5000].map((time) => currentWave(time).enemies.length),
    [1, 1, 2, 2, 3, 3],
  );
});

test('뒤처진 적은 다시 화면 가까이로 들어온다', () => {
  const state = emptyRun();
  const enemy = spawnEnemy(state, 'dust', -300, 0);
  hold(state, RIGHT, 60 * 12);
  assert.ok(Math.abs(enemy.x - state.player.x) < 1000);
});

test('위험 범위는 예고가 끝난 뒤에만 아프고, 탄은 맞히면 사라진다', () => {
  const state = emptyRun();
  const base = { owner: 'pin', x: 0, y: 0, damage: 10, life: 1 } as const;
  addHazard(state, { ...base, shape: { type: 'circle', radius: 5 }, warn: 0.5, isBullet: true });
  assert.equal(only(hold(state, STILL, 29), 'hurt').length, 0);
  assert.equal(only(hold(state, STILL, 3), 'hurt').length, 1);
  assert.equal(state.hazards.length, 0);
  state.player.invulnerable = 0;
  addHazard(state, { ...base, x: -200, shape: { type: 'band', angle: 0, length: 300, width: 20 } });
  assert.equal(only(hold(state, STILL, 1), 'hurt').length, 1);
});
