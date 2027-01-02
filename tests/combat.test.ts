/** 피해 · 발사체 · 범위 · 피격. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLIP, ENEMIES, enemyData } from '../src/data/enemies.ts';
import { PASSIVES, passiveData } from '../src/data/passives.ts';
import { LOOP, SCALING } from '../src/data/rules.ts';
import { OPENING, WAVES } from '../src/data/stages/grid.ts';
import { STAGES } from '../src/data/stages/index.ts';
import { WEAPONS, weaponData } from '../src/data/weapons.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import { createContext } from '../src/sim/context.ts';
import { ENEMY_DEFS } from '../src/sim/enemies/index.ts';
import { buildGrid } from '../src/sim/grid.ts';
import { levelStats, loopBossDamage, loopDamage, weaponStats } from '../src/sim/index.ts';
import { toughness } from '../src/sim/scaling.ts';
import { computeMods } from '../src/sim/mods.ts';
import { newWeapon } from '../src/sim/create-run.ts';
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
  assert.equal(near.maxHp - near.hp, levelStats(weaponData('pencil'), 1).damage);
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
  assert.equal(left.maxHp - left.hp, levelStats(weaponData('ruler'), 1).damage);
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
  const base = levelStats(weaponData('pencil'), 1);
  const [lead, coffee] = [passiveData('lead').perLevel, passiveData('coffee').perLevel];
  assert.ok(Math.abs(stats.damage - base.damage * (1 + 3 * (lead.damage ?? 0))) < 1e-9);
  assert.ok(Math.abs(stats.interval - base.interval * (1 + 5 * (coffee.interval ?? 0))) < 1e-9);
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
  const { hp, damage } = enemyData('dust');
  const { hpLinear, hpQuadratic, damageLinear, toughRate, toughSpan } = SCALING;
  const tough = 1 + (toughRate * state.time) / toughSpan;
  const grown = (1 + hpLinear * 10 + hpQuadratic * 100) * tough;
  assert.ok(Math.abs(enemy.maxHp - hp * grown) < 1e-9);
  assert.ok(Math.abs(enemy.damage - damage * (1 + damageLinear * 10)) < 1e-9);
});

test('단단해지기는 정해진 배율에서 멈추고, 올가미는 함께 커지며 보스에게는 닿지 않는다', () => {
  const measure = (time: number) => {
    const state = emptyRun();
    state.time = time;
    const enemy = spawnEnemy(state, 'dust', 500, 0).maxHp;
    const boss = spawnEnemy(state, 'crumple', 600, 0).maxHp;
    return { share: loopDamage(state) / enemy, boss, hit: loopBossDamage(state) };
  };
  const start = measure(0);
  for (const time of [450, 900, SCALING.toughSpan * 3]) {
    const late = measure(time);
    assert.ok(Math.abs(late.share - start.share) < 1e-9);
    assert.equal(late.boss, start.boss);
    assert.equal(late.hit, start.hit);
    assert.ok(toughness(time) <= SCALING.toughMax);
  }
  assert.equal(toughness(0), 1);
  assert.equal(toughness(SCALING.toughSpan * 3), SCALING.toughMax);
});

test('일반 적은 처음 나올 때의 낮은 레벨에서도 올가미 한 번에 지워진다', () => {
  for (const { id, hp } of ENEMIES) {
    // 지면마다 나오는 때가 다르면 가장 이른 때로 본다.
    const from = STAGES.flatMap(({ waves }) =>
      waves.filter(({ enemies }) => enemies.some((entry) => entry.id === id)),
    ).map((wave) => wave.from);
    // 느린 성장(1분에 1.5레벨)으로 잡는다. 봇은 10분에 23레벨쯤 된다.
    const level = 1 + (1.5 * Math.min(...from)) / 60;
    const power = LOOP.damage + LOOP.damagePerLevel * level;
    assert.ok(power >= hp, `${id} ${power} < ${hp}`);
  }
});

/** 새로 나타난 적을 나타난 순간의 자리로 모은다. */
function arrivals(state: GameState, ticks: number): Enemy[][] {
  const groups: Enemy[][] = [];
  let newest = Math.max(0, ...state.enemies.map((enemy) => enemy.id));
  for (let tick = 0; tick < ticks; tick += 1) {
    hold(state, STILL, 1);
    const fresh = state.enemies.filter((enemy) => enemy.id > newest);
    if (fresh.length === 0) continue;
    newest = Math.max(...fresh.map((enemy) => enemy.id));
    groups.push(fresh.map((enemy) => ({ ...enemy })));
  }
  return groups;
}

function spread(group: readonly Enemy[]): number {
  return Math.max(...group.flatMap((a) => group.map((b) => Math.hypot(a.x - b.x, a.y - b.y))));
}

/** 아무도 죽지 않는 판 */
function peaceful(time: number): GameState {
  const state = newRun();
  state.weapons = [];
  state.enemies = [];
  state.time = time;
  state.player.invulnerable = Infinity;
  return state;
}

test('판을 시작하면 정해진 거리에 먼지 뭉치 하나가 있다', () => {
  for (let seed = 0; seed < 10; seed += 1) {
    const { enemies } = newRun({ seed });
    assert.equal(enemies.length, 6);
    assert.ok(enemies.every((enemy) => enemy.type === 'dust'));
    for (const { x, y } of enemies) {
      assert.ok(Math.abs(Math.hypot(x, y) - OPENING.distance) <= OPENING.pack.radius);
    }
  }
});

test('먼지는 여섯 마리씩 뭉쳐서 화면 밖에 나타난다', () => {
  const seconds = 14;
  const groups = arrivals(peaceful(0), 60 * seconds);
  // 뭉치는 등장량을 미리 당겨 쓰므로 하나 더 나와 있을 수 있다.
  const packs = (currentWave(0).rate * seconds) / 6;
  assert.ok(groups.length >= Math.floor(packs) && groups.length <= packs + 1, `${groups.length}`);
  for (const group of groups) {
    assert.equal(group.length, 6);
    assert.ok(spread(group) <= OPENING.pack.radius * 2 + 2);
    assert.ok(group.every(({ x, y }) => Math.abs(x) > 640 || Math.abs(y) > 360));
  }
});

test('뭉치로 나와도 등장량과 구성은 마리 수로 맞고, 상한을 넘지 않는다', () => {
  const counts = { dust: 0, all: 0 };
  for (let round = 0; round < 60; round += 1) {
    const state = peaceful(70);
    state.rng = round;
    const born = arrivals(state, 60 * 30).flat();
    counts.all += born.length;
    counts.dust += born.filter((enemy) => enemy.type === 'dust').length;
  }
  // 1분의 구성은 먼지가 5분의 3이다. 뭉치 하나를 미리 당겨 쓰는 만큼은 넘칠 수 있다.
  const perSecond = counts.all / (60 * 30);
  const { rate } = currentWave(70);
  assert.ok(perSecond > rate - 0.05 && perSecond < rate + 6 / 30, `초당 ${perSecond}`);
  assert.ok(Math.abs(counts.dust / counts.all - 0.6) < 0.06, `먼지 ${counts.dust / counts.all}`);

  const full = peaceful(0);
  hold(full, STILL, 60 * 55);
  assert.equal(full.enemies.length, currentWave(0).cap);
  // GAME.md 9절의 구성: 0분 먼지, 1분 책벌레, 3분 클립, 5분 방울, 7분 압정병, 10분 얼룩, 15분 다시 둘
  assert.deepEqual(
    [0, 59, 60, 180, 300, 420, 600, 780, 900].map((time) => currentWave(time).enemies.length),
    [1, 1, 2, 3, 4, 5, 6, 6, 2],
  );
});

test('뒤처진 뭉치는 앞쪽 화면 밖으로 다시 모여서 들어온다', () => {
  const state = emptyRun();
  const pack = [-20, 0, 20].map((y) => spawnEnemy(state, 'dust', -300, y));
  hold(state, RIGHT, 60 * 5);
  assert.ok(pack.every((enemy) => enemy.x > state.player.x));
  assert.ok(pack.every((enemy) => enemy.x - state.player.x < 700));
  assert.ok(spread(pack) < 100);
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

test('내 범위는 직전 틱의 자리를 기억하고, 수명이 다하면 사라진다', () => {
  const state = armed('pencil', 1);
  const ctx = createContext(state, buildGrid([]));
  const shape = { type: 'circle', radius: 10 } as const;
  const zone = ctx.addZone({
    weapon: 'pencil',
    kind: 'blast',
    x: 0,
    y: 0,
    shape,
    damage: 1,
    life: 0.1,
  });
  assert.equal(zone.kind, 'blast');
  zone.x = 30;
  hold(state, STILL, 1);
  assert.equal(zone.px, 30);
  assert.equal(state.zones.length, 1);
  hold(state, STILL, 6);
  assert.equal(state.zones.length, 0);
});
