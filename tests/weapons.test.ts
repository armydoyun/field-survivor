/** 무기의 기본 동작. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WEAPONS, weaponData } from '../src/data/weapons.ts';
import { choose, levelStats, weaponStats } from '../src/sim/index.ts';
import { computeMods } from '../src/sim/mods.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import { cardText } from '../src/ui/cards.ts';
import { RIGHT, STILL, armed, hold, hurt, only, target, travel, emptyRun } from './helpers.ts';

test('무기 8종은 Lv1과 Lv5에서 실제로 피해를 주고 통계에 남는다', () => {
  for (const { id } of WEAPONS) {
    for (const level of [1, 5]) {
      const state = armed(id, null, level);
      const near = [0, 1, 2, 3].map((index) => {
        const angle = (index * Math.PI) / 2;
        return target(state, Math.cos(angle) * 70, Math.sin(angle) * 70);
      });
      // 압정은 놓은 자리를 밟아야 하므로 과녁 하나는 걷는 길 위에 둔다.
      near.push(target(state, 0, 0));
      hold(state, STILL, 240);
      assert.ok(near.some(hurt), `${id} Lv${level}`);
      assert.ok((state.stats.damage[id] ?? 0) > 0, `${id} Lv${level} 통계`);
    }
  }
});

test('완성형 16개는 모두 이름과 바뀌는 수치 줄이 있다', () => {
  for (const { id, evolutions } of WEAPONS) {
    assert.ok(evolutions, id);
    for (const branch of ['A', 'B'] as const) {
      const card = cardText({ kind: 'evolve', id, branch });
      assert.equal(card.title, evolutions[branch].name);
      assert.notEqual(card.change, '', `${id} ${branch}`);
    }
  }
});

test('Lv5가 되면 두 완성형이 선택지에 나오고, 하나를 고르면 다시 나오지 않는다', () => {
  const state = armed('ruler');
  state.player.xp = state.player.xpNeed;
  hold(state, STILL, 1);
  const evolves = state.choices?.filter((choice) => choice.kind === 'evolve') ?? [];
  assert.deepEqual(evolves, [
    { kind: 'evolve', id: 'ruler', branch: 'A' },
    { kind: 'evolve', id: 'ruler', branch: 'B' },
  ]);
  assert.equal(state.choices?.length, 3);
  choose(state, 1);
  assert.equal(state.weapons[0].evolution, 'B');
  state.player.xp = state.player.xpNeed;
  hold(state, STILL, 1);
  assert.ok(state.choices?.every((choice) => choice.kind !== 'evolve'));
});

test('완성형 수치는 Lv5 위에 덮이고 도구가 그 위에 적용된다', () => {
  const config = emptyRun().config;
  const mods = computeMods(config, [
    { id: 'carbon', level: 2 },
    { id: 'lens', level: 5 },
  ]);
  const whip = weaponStats({ ...newWeapon('ruler'), level: 5, evolution: 'A' }, mods);
  assert.ok(Math.abs(whip.radius - 300 * 1.5) < 1e-9);
  assert.equal(whip.count, 4);
  const planes = weaponStats({ ...newWeapon('plane'), level: 5, evolution: 'A' }, mods);
  assert.equal(planes.count, 7);
  assert.equal(weaponData('plane').levels.length, 5);
});

test('컴퍼스는 바늘이 돌며 같은 적을 주기마다 한 번만 찌른다', () => {
  const state = armed('compass', null, 1);
  const enemy = target(state, 70, 0);
  hold(state, STILL, 1);
  assert.equal(state.zones.filter((zone) => zone.kind === 'needle').length, 2);
  const hits = only(hold(state, STILL, 150), 'hit');
  // 한 바퀴(약 2.5초) 동안 두 바늘이 한 번씩 지난다.
  assert.ok(hits.length >= 1 && hits.length <= 3, `${hits.length}`);
  assert.ok(hurt(enemy));
  state.weapons[0].level = 5;
  hold(state, STILL, 1);
  assert.equal(state.zones.length, 4);
});

test('압정은 지나간 자리에 남고, 밟으면 터지고, 정해진 수를 넘지 않는다', () => {
  const state = armed('tack', null, 1);
  travel(state, RIGHT, 2400);
  const laid = () => state.zones.filter((zone) => zone.kind === 'tack');
  assert.equal(laid().length, 6);
  const spot = laid()[2];
  const victim = target(state, spot.x, spot.y);
  const beside = target(state, spot.x, spot.y + 40);
  const events = hold(state, STILL, 20);
  assert.ok(hurt(victim) && hurt(beside));
  assert.ok(state.zones.some((zone) => zone.kind === 'blast') || only(events, 'fire').length > 0);
  assert.ok(!laid().some((zone) => zone.id === spot.id));
});

test('고무줄은 적 사이를 튕긴다', () => {
  const state = armed('band', null, 1);
  const chain = [100, 200, 300].map((x, index) => target(state, x, index * 60));
  hold(state, STILL, 90);
  assert.ok(chain.every(hurt));
});

test('스테이플러는 가는 쪽과 상관없이 가장 가까운 적에게 쏜다', () => {
  const state = armed('stapler', null, 1);
  // 처음 바라보는 쪽은 오른쪽이다.
  const behind = target(state, -100, 0);
  const ahead = target(state, 200, 0);
  hold(state, STILL, 60);
  assert.ok(hurt(behind));
  assert.ok(!hurt(ahead));
});

test('스테이플러는 사거리 안에 적이 없으면 아끼고 있다가 쏜다', () => {
  const state = armed('stapler', null, 1);
  const { range } = levelStats(weaponData('stapler'), 1);
  const enemy = target(state, 0, range + 100);
  assert.equal(only(hold(state, STILL, 60), 'fire').length, 0);
  enemy.y = enemy.py = 100;
  assert.equal(only(hold(state, STILL, 1), 'fire').length, 1);
});

test('스테이플러는 연발하고 멈칫하게 한다', () => {
  const state = armed('stapler', null, 1);
  const enemy = Object.assign(target(state, 120, 0), { stun: 0 });
  const events = hold(state, STILL, 60);
  assert.equal(only(events, 'fire').length, 3);
  assert.equal(enemy.maxHp - enemy.hp, 3 * levelStats(weaponData('stapler'), 1).damage);
  assert.equal(only(events, 'hit').length, 3);
  // 멈칫하지 않았다면 1초 동안 60px를 왔을 것이다.
  assert.ok(enemy.x > 80, `${enemy.x}`);
});

test('형광펜은 무리 쪽에 띠를 칠해 0.3초마다 피해를 준다', () => {
  const state = armed('marker', null, 1);
  const enemy = target(state, 150, 0);
  const events = hold(state, STILL, 100);
  const stripe = state.zones.find((zone) => zone.kind === 'stripe');
  assert.equal(stripe, undefined);
  const ticks = only(events, 'hit').length;
  const { damage, duration, tick } = levelStats(weaponData('marker'), 1);
  assert.ok(Math.abs(ticks - duration / tick) <= 1, `${ticks}`);
  assert.ok(Math.abs(enemy.maxHp - enemy.hp - ticks * damage) < 1e-9);
});

test('형광펜 Lv4부터는 서로 다른 쪽에 두 줄을 칠한다', () => {
  const state = armed('marker', null, 4);
  const both = [target(state, 150, 0), target(state, -150, 0)];
  hold(state, STILL, 2);
  assert.equal(state.zones.filter((zone) => zone.kind === 'stripe').length, 2);
  hold(state, STILL, 30);
  assert.ok(both.every(hurt));
});

test('종이비행기는 쫓아가 터져 둘레까지 때린다', () => {
  const state = armed('plane', null, 1);
  const enemy = target(state, 200, 0);
  const beside = target(state, 200, 40);
  hold(state, STILL, 1);
  assert.equal(state.shots.length, 1);
  // 날아가는 동안 과녁이 옮겨 가도 따라간다.
  Object.assign(enemy, { y: -120 });
  Object.assign(beside, { y: -80 });
  const events = hold(state, STILL, 110);
  assert.ok(hurt(enemy) && hurt(beside));
  const { damage, radius } = levelStats(weaponData('plane'), 1);
  assert.equal(enemy.maxHp - enemy.hp, damage);
  assert.equal(beside.maxHp - beside.hp, damage);
  assert.ok(only(events, 'fire').some((event) => event.radius === radius));
});
