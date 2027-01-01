/** 데이터 표의 앞뒤 맞음과 등장 · 선택지. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/data/characters.ts';
import { ELITE, PIN } from '../src/data/enemies.ts';
import { PASSIVES, passiveData } from '../src/data/passives.ts';
import { SPAWN, VIEW } from '../src/data/rules.ts';
import { EVENTS } from '../src/data/stages/grid.ts';
import { weaponData } from '../src/data/weapons.ts';
import { damageEnemy } from '../src/sim/damage.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { addPickup } from '../src/sim/drops.ts';
import { createRun } from '../src/sim/index.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import { currentWave } from '../src/sim/systems/spawn.ts';
import type { GameState } from '../src/sim/types.ts';
import { STILL, emptyRun, hold, newRun, only } from './helpers.ts';

/** 사건만 일어나는 판 */
function eventsAt(time: number, index: number): GameState {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  state.time = time;
  state.director.nextEvent = index;
  return state;
}

test('도구 11종과 캐릭터 6명의 특성 · 해금 조건', () => {
  assert.equal(PASSIVES.length, 11);
  assert.equal(passiveData('carbon').maxLevel, 2);
  assert.deepEqual(
    CHARACTERS.map(({ id, weapon, unlock }) => [
      id,
      weapon,
      unlock && ('boss' in unlock ? unlock.boss : unlock.stamp),
    ]),
    [
      ['clerk', 'pencil', undefined],
      ['drafter', 'compass', 'crumple'],
      ['librarian', 'plane', 'spill'],
      ['painter', 'marker', 'bigLoop'],
      ['prankster', 'band', 'hundredLoops'],
      ['proofreader', 'eraser', 'won'],
    ],
  );
  for (const { id, weapon } of CHARACTERS) {
    const state = createRun({ seed: 1, characterId: id, meta: {} });
    assert.equal(state.weapons[0].id, weapon);
  }
  const drafter = createRun({ seed: 1, characterId: 'drafter', meta: {} });
  const librarian = createRun({ seed: 1, characterId: 'librarian', meta: {} });
  assert.equal(drafter.mods.area, 0.1);
  assert.equal(librarian.mods.magnetRate, 0.3);
});

test('잉크 방울은 죽으면 작은 둘로 갈라지고, 작은 것은 더 갈라지지 않는다', () => {
  const state = emptyRun();
  const blot = spawnEnemy(state, 'blot', 300, 0);
  damageEnemy(state, blot, blot.hp, 'pencil');
  hold(state, STILL, 1);
  assert.equal(state.enemies.length, 2);
  assert.ok(state.enemies.every((child) => child.type === 'blot' && child.radius < blot.radius));
  assert.ok(state.enemies.every((child) => child.hp < blot.maxHp));
  for (const child of state.enemies) damageEnemy(state, child, child.hp, 'pencil');
  hold(state, STILL, 1);
  assert.equal(state.enemies.length, 0);
});

test('압정병은 거리를 두고 빨간 탄을 쏘며, 다가가면 물러난다', () => {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  const shooter = spawnEnemy(state, 'pin', 220, 0);
  hold(state, STILL, Math.round(PIN.interval * 60) + 5);
  const bullet = state.hazards.find((hazard) => hazard.owner === 'pin');
  assert.ok(bullet?.isBullet);
  assert.equal(bullet.damage, PIN.bulletDamage);
  assert.equal(shooter.x, 220);
  shooter.x = 100;
  hold(state, STILL, 30);
  assert.ok(shooter.x > 100);
});

test('얼룩은 밀리지 않는다', () => {
  const state = emptyRun();
  const smudge = spawnEnemy(state, 'smudge', 200, 0);
  damageEnemy(state, smudge, 1, 'ruler', { push: 100 });
  assert.deepEqual(smudge.push, { x: 0, y: 0 });
});

test('사건은 정해진 시각에 한 번씩 일어난다', () => {
  assert.ok(EVENTS.every((event, index) => index === 0 || event.at >= EVENTS[index - 1].at));
  assert.deepEqual(
    EVENTS.filter((event) => event.type === 'boss').map((event) => [event.at, event.boss]),
    [
      [300, 'crumple'],
      [600, 'spill'],
      [900, 'shredder'],
    ],
  );
  const elite = eventsAt(119.9, 0);
  hold(elite, STILL, 1);
  assert.equal(elite.enemies.length, 0);
  hold(elite, STILL, 10);
  assert.equal(elite.enemies.length, 1);
  assert.equal(elite.enemies[0].rank, 'elite');
  hold(elite, STILL, 10);
  assert.equal(elite.enemies.length, 1);
});

test('포위는 사방을 둘러싸고, 떼는 한쪽에서 몰려온다', () => {
  const index = EVENTS.findIndex((event) => event.type === 'ring');
  const ring = eventsAt(EVENTS[index].at, index);
  hold(ring, STILL, 1);
  const { count } = EVENTS[index] as { count: number };
  assert.equal(ring.enemies.length, count);
  const quadrants = new Set(ring.enemies.map(({ x, y }) => `${x > 0}${y > 0}`));
  assert.equal(quadrants.size, 4);
  assert.ok(ring.enemies.every(({ x, y }) => Math.abs(Math.hypot(x, y) - SPAWN.ringRadius) < 3));

  const at = EVENTS.findIndex((event) => event.type === 'swarm');
  const swarm = eventsAt(EVENTS[at].at, at);
  hold(swarm, STILL, 1);
  assert.equal(swarm.enemies.filter((enemy) => enemy.type === 'bug').length, 60);
});

test('보스는 화면 안에 나타나고, 보스가 있는 동안 일반 등장은 절반이 된다', () => {
  const index = EVENTS.findIndex((event) => event.type === 'boss');
  const state = eventsAt(EVENTS[index].at, index);
  const events = hold(state, STILL, 1);
  assert.deepEqual(only(events, 'boss'), [{ type: 'boss', boss: 'crumple', phase: 'spawn' }]);
  const [boss] = state.enemies;
  assert.ok(Math.abs(boss.x) < VIEW.width / 2 && Math.abs(boss.y) < VIEW.height / 2);

  const born = (withBoss: boolean) => {
    const run = newRun();
    run.weapons = [];
    run.enemies = [];
    run.player.invulnerable = Infinity;
    run.time = 301;
    run.director.nextEvent = EVENTS.length;
    if (withBoss) spawnEnemy(run, 'spill', 3000, 0).stun = Infinity;
    hold(run, STILL, 60 * 20);
    return run.enemies.filter((enemy) => enemy.rank !== 'boss').length;
  };
  const [normal, halved] = [born(false), born(true)];
  const expected = currentWave(301).rate * 20;
  assert.ok(Math.abs(normal - expected) <= 6, `${normal}`);
  assert.ok(Math.abs(halved - expected * SPAWN.bossRate) <= 6, `${halved}`);
});

test('정예는 체력 8배 · 크기 1.6배이고 죽으면 도장 상자를 남긴다', () => {
  const index = EVENTS.findIndex((event) => event.type === 'elite');
  const state = eventsAt(EVENTS[index].at, index);
  hold(state, STILL, 1);
  const [elite] = state.enemies;
  const plain = spawnEnemy(state, elite.type, 0, 500);
  assert.ok(Math.abs(elite.maxHp / plain.maxHp - ELITE.hp) < 0.01);
  assert.equal(elite.radius, plain.radius * ELITE.size);
  damageEnemy(state, elite, elite.hp, 'pencil');
  hold(state, STILL, 1);
  assert.equal(state.pickups.filter((pickup) => pickup.kind === 'chest').length, 1);
});

test('도장 상자는 가진 것 1 ~ 3개를 바로 올리고 게임을 멈추지 않는다', () => {
  const counts = new Set<number>();
  for (let seed = 1; seed <= 60; seed += 1) {
    const state = emptyRun({ seed });
    state.weapons = [newWeapon('pencil'), newWeapon('ruler')];
    state.passives = [{ id: 'lead', level: 1 }];
    const chest = addPickup(state, 'chest', 200, 0, 0);
    // 멀리 있는 상자는 끌려오지 않는다.
    hold(state, STILL, 5);
    assert.equal(chest.x, 200);
    chest.x = 0;
    const events = hold(state, STILL, 1);
    const [{ gains }] = only(events, 'chest');
    counts.add(gains.length);
    assert.equal(state.status, 'running');
    assert.equal(state.pickups.length, 0);
    const total =
      state.weapons.reduce((sum, slot) => sum + slot.level, 0) + state.passives[0].level;
    assert.equal(total, 3 + gains.length);
  }
  assert.deepEqual([...counts].sort(), [1, 2, 3]);
});

test('올릴 것이 없는 상자는 골드를 준다. 완성형은 상자가 정하지 않는다', () => {
  const state = emptyRun();
  state.weapons = [{ ...newWeapon('pencil'), level: weaponData('pencil').levels.length }];
  addPickup(state, 'chest', 0, 0, 0);
  const [{ gains }] = only(hold(state, STILL, 1), 'chest');
  assert.deepEqual(gains, [{ kind: 'gold', amount: 25 }]);
  assert.equal(state.weapons[0].evolution, null);
  assert.equal(state.stats.bonusGold, 25);
});
