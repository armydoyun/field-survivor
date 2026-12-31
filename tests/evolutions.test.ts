/** 완성형 무기. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOOP, TICK } from '../src/data/rules.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { weaponStats } from '../src/sim/index.ts';
import type { Branch } from '../src/sim/types.ts';
import {
  RIGHT,
  STILL,
  armed,
  emptyRun,
  hold,
  hurt,
  lasso,
  light,
  only,
  target,
  travel,
} from './helpers.ts';

test('연필 A 샤프는 훨씬 자주 쏜다', () => {
  const shots = (branch: Branch | null) => {
    const state = armed('pencil', branch);
    target(state, 150, 0);
    return (
      only(hold(state, STILL, 120), 'fire').length / weaponStats(state.weapons[0], state.mods).count
    );
  };
  assert.ok(shots('A') >= shots(null) * 2, `${shots('A')} / ${shots(null)}`);
});

test('연필 B 색연필은 세 갈래로 쏘고 끝까지 뚫는다', () => {
  const state = armed('pencil', 'B');
  const row = [70, 120, 170, 220, 270].map((x) => target(state, x, 0));
  const events = hold(state, STILL, 1);
  const angles = only(events, 'fire').map((event) => event.angle);
  assert.equal(angles.length, 3);
  assert.equal(new Set(angles).size, 3);
  hold(state, STILL, 40);
  assert.ok(row.every(hurt));
});

test('자 A 줄자는 멀리까지 좁게 후려친다', () => {
  const state = armed('ruler', 'A');
  state.mods.count = -1;
  const far = target(state, 270, 0);
  const side = target(state, 0, 120);
  hold(state, STILL, 1);
  assert.ok(hurt(far));
  assert.ok(!hurt(side));
});

test('자 B 삼각자는 120도 간격의 세 방향을 때린다', () => {
  const state = armed('ruler', 'B');
  const at = [0, 1, 2].map((index) => {
    const angle = (index * Math.PI * 2) / 3;
    return target(state, Math.cos(angle) * 70, Math.sin(angle) * 70);
  });
  const events = hold(state, STILL, 1);
  assert.ok(at.every(hurt));
  assert.equal(only(events, 'fire').length, 3);
});

test('컴퍼스 A 큰 원은 반경 150에서 밀어낸다', () => {
  const state = armed('compass', 'A');
  const enemy = light(state, 150, 0);
  hold(state, STILL, 120);
  assert.ok(hurt(enemy));
  assert.ok(Math.hypot(enemy.x, enemy.y) > 160);
});

test('컴퍼스 B 겹원은 안쪽 겹이 거꾸로 돈다', () => {
  const state = armed('compass', 'B');
  const inner = target(state, 0, 50);
  hold(state, STILL, 1);
  const needles = state.zones.filter((zone) => zone.kind === 'needle');
  assert.equal(needles.length, 8);
  const angles = () => [0, 4].map((index) => Math.atan2(needles[index].y, needles[index].x));
  const before = angles();
  hold(state, STILL, 6);
  const [outer, within] = angles().map((angle, index) => Math.sin(angle - before[index]));
  assert.ok(outer > 0 && within < 0);
  hold(state, STILL, 120);
  assert.ok(hurt(inner));
});

test('압정 A 상자는 터질 때 여덟 방향으로 압정이 튄다', () => {
  const state = armed('tack', 'A');
  target(state, 0, 0);
  let shards = 0;
  for (let tick = 0; tick < 30; tick += 1) {
    hold(state, STILL, 1);
    shards = Math.max(shards, state.shots.filter((shot) => shot.weapon === 'tack').length);
  }
  assert.ok(shards >= 8, `${shards}`);
});

test('압정 B 자석 압정은 둘레의 적을 당긴 뒤 터진다', () => {
  const state = armed('tack', 'B');
  target(state, 0, 0);
  const pulled = light(state, 100, 0);
  hold(state, STILL, 60);
  assert.ok(pulled.x < 60, `${pulled.x}`);
  assert.ok(hurt(pulled));
});

test('고무줄 A 새총은 크고 느린 한 발이 모두를 밀친다', () => {
  const state = armed('band', 'A');
  const row = [80, 160, 240].map((x) => light(state, x, 0));
  hold(state, STILL, 1);
  assert.equal(state.shots.length, 1);
  assert.ok(state.shots[0].radius > 10);
  hold(state, STILL, 90);
  assert.ok(row.every(hurt));
  assert.ok(row.every((enemy, index) => enemy.x > [80, 160, 240][index] + 20));
});

test('고무줄 B 뭉치는 튕길 때 둘로 갈라지되 끝없이 늘지 않는다', () => {
  const state = armed('band', 'B');
  state.mods.count = -1;
  for (let index = 0; index < 12; index += 1) target(state, 90 + index * 20, (index % 3) * 50);
  let most = 0;
  for (let tick = 0; tick < 60; tick += 1) {
    hold(state, STILL, 1);
    most = Math.max(most, state.shots.length);
  }
  assert.ok(most >= 3 && most <= 8, `${most}`);
});

test('스테이플러 A 타카는 쉬지 않고 박는다', () => {
  const fired = (branch: Branch | null) => {
    const state = armed('stapler', branch);
    target(state, 120, 0);
    return only(hold(state, STILL, 240), 'fire').length;
  };
  assert.ok(fired('A') >= 40 && fired(null) <= 25, `${fired('A')} / ${fired(null)}`);
});

test('스테이플러 B 제본기는 맞은 무리를 한데 묶는다', () => {
  const state = armed('stapler', 'B');
  const center = Object.assign(light(state, 120, 0), { stun: 0 });
  const beside = Object.assign(light(state, 150, 50), { stun: 0 });
  hold(state, STILL, 40);
  assert.ok(Math.hypot(beside.x - center.x, beside.y - center.y) < 25);
  assert.ok(beside.stun > 0);
});

test('형광펜 A 굵은 마커는 잉크 선에 닿은 적도 다치게 한다', () => {
  const state = armed('marker', 'A');
  state.weapons[0].cooldown = Infinity;
  travel(state, RIGHT, 300);
  // 칠해진 형광 선(폭 18)에 몸이 닿는 적만 다친다.
  const onLine = target(state, state.player.x - 150, 16);
  const off = target(state, state.player.x - 150, 30);
  hold(state, STILL, 20);
  assert.ok(hurt(onLine));
  assert.ok(!hurt(off));
  assert.equal(state.zones.length, 0);
});

test('형광펜 B 표시는 칠해진 적에게 올가미 피해를 두 배로 만든다', () => {
  const loopHit = (branch: Branch | null) => {
    const state = armed('marker', branch);
    const enemy = target(state, 60, 60);
    hold(state, STILL, 30);
    state.weapons = [];
    const events = [
      travel(state, RIGHT, 125),
      travel(state, { x: 0, y: 1 }, 125),
      travel(state, { x: -1, y: 0 }, 125),
      travel(state, { x: 0, y: -1 }, 125),
    ].flat();
    const hit = only(events, 'hit').find((event) => event.source === 'loop');
    assert.ok(hit && hurt(enemy));
    return hit.amount;
  };
  assert.equal(loopHit('B'), loopHit(null) * 2);
});

test('표시된 적을 올가미로 지우면 경험치를 두 배 더 준다', () => {
  const worth = (marked: number) => {
    const state = emptyRun();
    const enemy = spawnEnemy(state, 'dust', 0, 0);
    Object.assign(enemy, { stun: Infinity, marked });
    state.player.xpNeed = Infinity;
    lasso(state, { x: 0, y: 0 });
    return state.player.xp / enemy.xp;
  };
  assert.equal(worth(0), LOOP.xpRate);
  assert.equal(worth(4), LOOP.xpRate * LOOP.markedXpRate);
  // 올가미가 닫힌 틱에 표시가 끝나도 칠해진 채로 지워진 것이다.
  assert.equal(worth(TICK * 2.5), LOOP.xpRate * LOOP.markedXpRate);
});

test('종이비행기 A 편대는 다섯 대씩, B 폭격기는 크게 한 대', () => {
  const squad = armed('plane', 'A');
  target(squad, 200, 0);
  hold(squad, STILL, 1);
  assert.equal(squad.shots.length, 5);

  const bomber = armed('plane', 'B');
  const [aim, edge] = [target(bomber, 200, 0), target(bomber, 200, 130)];
  hold(bomber, STILL, 1);
  assert.equal(bomber.shots.length, 1);
  // 화면이 크게 그리도록 몸도 크다.
  assert.ok(bomber.shots[0].radius > squad.shots[0].radius);
  hold(bomber, STILL, 70);
  assert.ok(hurt(aim) && hurt(edge));
});
