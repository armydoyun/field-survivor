/** 잉크 선과 올가미. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOOP, PLAYER, TICK } from '../src/data/rules.ts';
import { TIERS } from '../src/data/tiers.ts';
import { damageEnemy } from '../src/sim/damage.ts';
import { spawnEnemy, addHazard } from '../src/sim/entities.ts';
import { addPickup } from '../src/sim/drops.ts';
import { healRate } from '../src/sim/healing.ts';
import { loopBossDamage } from '../src/sim/index.ts';
import type { GameState, Input } from '../src/sim/types.ts';
import {
  DOWN,
  LEFT,
  RIGHT,
  STILL,
  UP,
  draw,
  emptyRun,
  hold,
  newRun,
  only,
  travel,
} from './helpers.ts';

const DOWN_RIGHT: Input = { x: 1, y: 1 };
const DOWN_LEFT: Input = { x: -1, y: 1 };
const UP_LEFT: Input = { x: -1, y: -1 };
const UP_RIGHT: Input = { x: 1, y: -1 };

function square(side: number): [Input, number][] {
  return [
    [RIGHT, side],
    [DOWN, side],
    [LEFT, side],
    [UP, side],
  ];
}

/** 움직이지 않는 적. 올가미 안팎만 본다. */
function pin(state: GameState, x: number, y: number) {
  const enemy = spawnEnemy(state, 'dust', x, y);
  enemy.stun = Infinity;
  return enemy;
}

test('한 변 125px 사각형이 기본 선 길이로 닫힌다', () => {
  const state = emptyRun();
  state.mods.trail = 0;
  assert.equal(only(draw(state, square(125)), 'loop').length, 1);
});

test('대각선으로 그린 마름모와 여덟 방향으로 그린 원도 닫힌다', () => {
  const diamond: [Input, number][] = [
    [DOWN_RIGHT, 125],
    [DOWN_LEFT, 125],
    [UP_LEFT, 125],
    [UP_RIGHT, 125],
  ];
  assert.equal(only(draw(emptyRun(), diamond), 'loop').length, 1);
  const directions = [RIGHT, DOWN_RIGHT, DOWN, DOWN_LEFT, LEFT, UP_LEFT, UP, UP_RIGHT];
  const circle = directions.map((input): [Input, number] => [input, 60]);
  assert.equal(only(draw(emptyRun(), circle), 'loop').length, 1);
});

/** 가로 · 세로 · 되돌아오는 변이 [a, b, c]배로 어긋난 사각형을 그린 뒤 위로 올라간다. */
function sloppySquare(lead: number, scales: readonly number[]): number {
  const [a, b, c] = scales.map((scale) => 125 * scale);
  const path: [Input, number][] = [
    [RIGHT, lead + a],
    [DOWN, b],
    [LEFT, c],
    [UP, 180],
  ];
  return only(draw(emptyRun(), path), 'loop').length;
}

test('변의 길이가 어긋난 사각형도 닫힌다', () => {
  // 움직이던 중이면 앞서 남긴 선까지 이어져 있어 20%씩 어긋나도 된다.
  for (const scales of [
    [1.2, 1, 0.8],
    [0.8, 1.2, 1.2],
    [1, 0.8, 1.2],
    [1.2, 1.2, 1.2],
  ]) {
    assert.equal(sloppySquare(120, scales), 1, `움직이던 중 ${scales}`);
  }
  // 막 출발했으면 시작점을 지나친 거리가 24px 안쪽이면 된다.
  for (const scales of [
    [1.2, 1, 0.8],
    [1, 1.1, 1.15],
    [0.9, 1.1, 1.05],
  ]) {
    assert.equal(sloppySquare(0, scales), 1, `막 출발 ${scales}`);
  }
});

test('직선으로 왕복하거나 제자리에서 떨면 닫히지 않는다', () => {
  const back = draw(emptyRun(), [
    [RIGHT, 220],
    [LEFT, 220],
    [RIGHT, 220],
  ]);
  assert.equal(only(back, 'loop').length, 0);
  const shake = Array.from({ length: 40 }, () => square(12)).flat();
  assert.equal(only(draw(emptyRun(), shake), 'loop').length, 0);
  assert.equal(only(hold(emptyRun(), STILL, 300), 'loop').length, 0);
});

test('선은 최대 길이를 넘지 않고 서 있으면 짧아진다', () => {
  const state = emptyRun();
  travel(state, RIGHT, 900);
  assert.ok(Math.abs(state.trail.length - LOOP.length * 1.2) < 1e-6);
  const tail = state.trail.points[0];
  assert.ok(Math.abs(state.player.x - tail.x - state.trail.length) < 1e-6);
  hold(state, STILL, 60);
  assert.ok(Math.abs(state.trail.length - (LOOP.length * 1.2 - LOOP.idleShrink)) < 1e-6);
  hold(state, STILL, 120);
  assert.equal(state.trail.length, 0);
});

test('안의 적만 지우고 밖의 적은 그대로 둔다', () => {
  const state = emptyRun();
  const inside = [pin(state, 60, 60), pin(state, 90, 50)];
  const outside = pin(state, 220, 60);
  const [loop] = only(draw(state, square(125)), 'loop');
  assert.equal(loop.kills, 2);
  assert.ok(inside.every((enemy) => enemy.hp <= 0));
  assert.equal(outside.hp, outside.maxHp);
  assert.deepEqual(state.enemies, [outside]);
  assert.equal(state.stats.loopBest, 2);
});

test('보스는 올가미 피해의 절반만 받는다', () => {
  const state = emptyRun();
  const enemy = pin(state, 60, 60);
  enemy.rank = 'boss';
  enemy.hp = 1000;
  draw(state, square(125));
  assert.equal(1000 - enemy.hp, loopBossDamage(state));
});

test('올가미 피해는 적 체력과 같은 배율로 커져 어느 시각의 적이든 한 번에 지운다', () => {
  for (const minute of [0, 5, 10, 15]) {
    const state = emptyRun();
    state.time = minute * 60;
    const foe = pin(state, 60, 60);
    const boss = pin(state, 90, 60);
    Object.assign(boss, { rank: 'boss', hp: 1000 });
    const [loop] = only(draw(state, square(125)), 'loop');
    assert.equal(loop.kills, 1, `${minute}분`);
    assert.ok(foe.hp <= 0);
    // 보스에게는 시각과 관계없이 같은 피해가 들어간다.
    assert.equal(1000 - boss.hp, (LOOP.damage + LOOP.damagePerLevel) * LOOP.bossRate);
  }
});

test('안의 경험치는 바로 먹고 적 탄은 사라진다', () => {
  const state = emptyRun();
  // 흡수 반경(80)에 걸리지 않게 큰 사각형의 가운데에 둔다.
  addPickup(state, 'xp', 90, 90, 2);
  addPickup(state, 'xp', 300, 75, 2);
  const bullet = {
    owner: 'pin',
    shape: { type: 'circle', radius: 5 },
    damage: 1,
    life: 99,
  } as const;
  addHazard(state, { ...bullet, x: 90, y: 90, isBullet: true });
  addHazard(state, { ...bullet, x: 300, y: 80, isBullet: true });
  const events = draw(state, square(175));
  const [loop] = only(events, 'loop');
  assert.equal(loop.absorbed, 1);
  assert.equal(loop.erased, 1);
  // 지운 탄의 자리는 이벤트에 남는다.
  assert.deepEqual(
    only(events, 'erase').map(({ x, y }) => [x, y]),
    [[90, 90]],
  );
  assert.equal(state.player.xp, 2);
  assert.equal(state.pickups.length, 1);
  assert.equal(state.hazards.length, 1);
});

test('올가미로 지운 적의 경험치는 바로 들어오고, 무기로 지운 것은 바닥에 남는다', () => {
  const state = emptyRun();
  pin(state, 90, 90).xp = 2;
  const other = pin(state, 90, -200);
  const [loop] = only(draw(state, square(175)), 'loop');
  assert.equal(loop.kills, 1);
  assert.equal(loop.absorbed, 1);
  // 올가미로 지운 적은 경험치를 50% 더 준다.
  assert.equal(state.player.xp, 2 * LOOP.xpRate);
  assert.equal(state.pickups.length, 0);
  damageEnemy(state, other, 999, 'pencil');
  hold(state, STILL, 1);
  assert.deepEqual(
    state.pickups.map((pickup) => pickup.value),
    [other.xp],
  );
});

test('고리가 닫히면 잠깐 맞지 않는다', () => {
  const state = emptyRun();
  while (state.stats.loops === 0) {
    draw(state, [
      [RIGHT, 125],
      [DOWN, 125],
      [LEFT, 125],
    ]);
    for (let tick = 0; tick < 60 && state.stats.loops === 0; tick += 1) hold(state, UP, 1);
  }
  const foe = spawnEnemy(state, 'dust', state.player.x, state.player.y);
  foe.stun = Infinity;
  const safe = Math.round(LOOP.invulnerable / TICK) - 2;
  assert.equal(only(hold(state, STILL, safe), 'hurt').length, 0);
  assert.equal(only(hold(state, STILL, 4), 'hurt').length, 1);
});

test('한 번에 5마리를 지워야 별이 나온다', () => {
  for (const [count, stars] of [
    [4, 0],
    [5, 1],
  ]) {
    const state = emptyRun();
    for (let index = 0; index < count; index += 1) pin(state, 45 + index * 9, 62);
    state.player.xpNeed = Infinity;
    const events = draw(state, square(125));
    const eaten = only(events, 'pickup').filter((event) => event.kind === 'star').length;
    const lying = state.pickups.filter((pickup) => pickup.kind === 'star').length;
    assert.equal(eaten + lying, stars, `${count}마리`);
  }
});

test('보상 별은 바닥에 남지 않고 그 자리에서 먹는다', () => {
  const state = emptyRun();
  for (let index = 0; index < LOOP.starKills; index += 1) pin(state, 45 + index * 9, 62);
  state.player.xpNeed = Infinity;
  const events = draw(state, square(125));
  const star = only(events, 'pickup').find((event) => event.kind === 'star');
  assert.equal(star?.value, LOOP.starXp);
  assert.equal(only(events, 'loop')[0].absorbed, LOOP.starKills + 1);
  assert.equal(state.pickups.length, 0);
});

/** 별을 얻을 만큼 지우고 나서의 회복 이벤트 */
function starred(hp: number, tier = 0, kills: number = LOOP.starKills) {
  const state = newRun({ tier });
  state.enemies = [];
  state.director.debt = -Infinity;
  state.weapons = [];
  for (let index = 0; index < kills; index += 1) pin(state, 45 + index * 9, 62).damage = 0;
  state.player.xpNeed = Infinity;
  state.player.hp = hp;
  const events = draw(state, square(125));
  return { state, heals: only(events, 'heal') };
}

test('별을 얻으면 체력이 조금 차고, 덧칠의 회복 배율이 걸린다', () => {
  for (const tier of [0, TIERS.length]) {
    const { state, heals } = starred(PLAYER.hp / 2, tier);
    const amount = LOOP.starHeal * healRate(state);
    assert.deepEqual(heals, [{ type: 'heal', amount }]);
    assert.equal(state.player.hp, PLAYER.hp / 2 + amount);
  }
});

test('별을 못 얻거나 체력이 가득이면 회복도 알림도 없고, 최대 체력을 넘지 않는다', () => {
  assert.equal(starred(PLAYER.hp / 2, 0, LOOP.starKills - 1).heals.length, 0);
  assert.equal(starred(PLAYER.hp).heals.length, 0);
  const nearly = starred(PLAYER.hp - LOOP.starHeal / 4);
  assert.equal(nearly.state.player.hp, PLAYER.hp);
  assert.equal(nearly.heals[0].amount, LOOP.starHeal / 4);
});

test('발동하면 선이 비고, 재사용 대기 중에는 닫혀도 발동하지 않는다', () => {
  const state = emptyRun();
  draw(state, [
    [RIGHT, 125],
    [DOWN, 125],
    [LEFT, 125],
  ]);
  while (state.stats.loops === 0) hold(state, UP, 1);
  assert.equal(state.trail.length, 0);
  assert.equal(state.trail.cooldown, LOOP.cooldown);
  // 대기 시간 동안 걷는 거리보다 짧은 고리는 그 안에 완성된다.
  const side = (PLAYER.speed * LOOP.cooldown) / 4 - 2;
  assert.equal(only(draw(state, square(side)), 'loop').length, 0);
  assert.equal(state.stats.loops, 1);
});

test('죽은 적은 다시 맞지 않는다', () => {
  const state = emptyRun();
  const enemy = pin(state, 60, 60);
  damageEnemy(state, enemy, 100, 'pencil');
  damageEnemy(state, enemy, 100, 'loop');
  assert.equal(enemy.killer, 'pencil');
  assert.equal(state.stats.damage.loop, undefined);
});
