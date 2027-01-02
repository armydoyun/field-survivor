/** 원고지의 새 적: 괄호 벗기기 · 느낌표의 불 · 말줄임표 · 흘림 글씨. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BANG, CURSIVE, ELLIPSIS } from '../src/data/enemies.ts';
import { NEAT } from '../src/data/habits.ts';
import { TICK } from '../src/data/rules.ts';
import type { Archive } from '../src/app/archive.ts';
import { defaultProfile } from '../src/app/profile.ts';
import { screenData } from '../src/app/screen-data.ts';
import type { StageId } from '../src/data/schema.ts';
import { stageData } from '../src/data/stages/index.ts';
import { createContext } from '../src/sim/context.ts';
import { buildGrid } from '../src/sim/grid.ts';
import { updateEnemies } from '../src/sim/systems/enemies.ts';
import { eraseEnemies } from '../src/sim/systems/loop-damage.ts';
import { spawnGroup } from '../src/sim/systems/spawn.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { closeLoop } from '../src/sim/systems/lasso.ts';
import type { GameEvent, GameState, Point } from '../src/sim/types.ts';
import { STILL, emptyRun, hold, only } from './helpers.ts';

const ring = (radius: number, center: Point): Point[] =>
  Array.from({ length: 48 }, (_, index) => {
    const angle = (index / 48) * Math.PI * 2;
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });

const AT = { x: 300, y: 0 };

function setUp(type: 'paren' | 'bang', characterId: 'clerk' | 'drafter' = 'clerk') {
  const state = emptyRun({ stage: 'manuscript', characterId });
  const enemy = spawnEnemy(state, type, AT.x, AT.y);
  return { state, enemy };
}

const ticks = (seconds: number) => Math.ceil(seconds / TICK) + 2;
const alive = (state: GameState) => state.enemies.length;

test('괄호는 첫 고리에 괄호만 벗겨지고 두 번째에 지워진다', () => {
  const { state, enemy } = setUp('paren');
  closeLoop(state, ring(60, AT));
  assert.equal(enemy.hp, enemy.maxHp);
  assert.equal(enemy.memory.bare, 1);
  assert.equal(only(state.events, 'strip').length, 1);
  closeLoop(state, ring(60, AT));
  assert.ok(enemy.hp <= 0);
});

test('덧그린 고리는 벗긴 속을 지운다', () => {
  const { state, enemy } = setUp('paren');
  state.mods.echo = 1;
  closeLoop(state, ring(60, AT));
  enemy.speed = 0;
  hold(state, STILL, 60);
  assert.equal(alive(state), 0);
});

test('느낌표는 몸 가운데가 고리 안일 때만 불이 붙고, 1.4초 뒤 터진다', () => {
  const { state, enemy } = setUp('bang');
  enemy.speed = 0;
  // 몸은 닿지만 가운데는 밖
  closeLoop(state, ring(40, { x: AT.x + 48, y: AT.y }));
  assert.equal(state.hazards.length, 0);
  assert.equal(enemy.hp, enemy.maxHp);

  closeLoop(state, ring(60, AT));
  closeLoop(state, ring(60, AT));
  assert.equal(state.hazards.length, 1);
  assert.equal(enemy.hp, enemy.maxHp);
  state.player.x = AT.x - BANG.radius / 2;
  state.player.invulnerable = 0;
  const hp = state.player.hp;
  hold(state, STILL, ticks(BANG.fuse) - 12);
  assert.equal(alive(state), 1);
  assert.equal(state.player.hp, hp);
  const events = hold(state, STILL, 12);
  assert.equal(alive(state), 0);
  assert.ok(state.player.hp < hp);
  assert.equal(only(events, 'kill').length, 0);
  assert.equal(state.pickups.length, 0);
});

test('불붙은 동안 지우면 터지지 않는다', () => {
  const { state, enemy } = setUp('bang');
  closeLoop(state, ring(60, AT));
  enemy.hp = 0;
  enemy.killer = 'pencil';
  hold(state, STILL, 1);
  assert.equal(state.hazards.length, 0);
});

test('제도사가 넓힌 자리는 느낌표에 불을 붙이지 않고 괄호는 벗긴다', () => {
  const radius = 60;
  // 그은 원의 밖, 넓힌 원의 안
  const outside = { x: AT.x + radius * ((1 + NEAT.scale) / 2), y: AT.y };
  for (const type of ['bang', 'paren'] as const) {
    const { state, enemy } = setUp(type, 'drafter');
    Object.assign(enemy, outside);
    closeLoop(state, ring(radius, AT));
    assert.equal(state.hazards.length, 0);
    assert.equal(enemy.memory.bare, type === 'paren' ? 1 : undefined);
    assert.equal(enemy.hp, enemy.maxHp);
  }
});

test('공개 전의 지면은 그것을 골랐을 때만 고르기 줄에 나오고 기록을 만들지 않는다', () => {
  const profile = defaultProfile();
  const rows = (stage: StageId) =>
    screenData({ profile, saved: () => null } as unknown as Archive, {
      screen: 'select',
      state: null,
      settlement: null,
      stage,
      character: 'clerk',
      notice: null,
      touch: false,
    }).stages;
  assert.ok(rows('grid').every(({ data }) => !data.hidden));
  assert.ok(rows('manuscript').some(({ data, chosen }) => data.id === 'manuscript' && chosen));
  assert.deepEqual(profile.stages.manuscript, undefined);
});

function dots() {
  const state = emptyRun({ stage: 'manuscript' });
  const line = spawnGroup(state, 'ellipsis', AT, 3);
  for (const dot of line) dot.speed = 0;
  return { state, line };
}

const xpGot = (events: GameEvent[]) =>
  only(events, 'pickup').reduce((sum, { value }) => sum + value, 0);

test('말줄임표는 셋이 줄지어 나와 앞의 점을 따라온다', () => {
  const state = emptyRun({ stage: 'manuscript' });
  assert.deepEqual(spawnGroup(state, 'ellipsis', AT, 2), []);
  const line = spawnGroup(state, 'ellipsis', AT, 3);
  assert.equal(line.length, 3);
  hold(state, STILL, 120);
  assert.ok(line[0].x < line[1].x && line[1].x < line[2].x);
  assert.ok(line[0].x < AT.x - 100);
  assert.ok(line[2].x - line[0].x < 70);
});

test('말줄임표 셋을 한 고리에 지우면 경험치가 두 배이고 하나씩이면 아니다', () => {
  const together = dots().state;
  const apart = dots();
  closeLoop(together, ring(80, AT));
  const whole = xpGot(hold(together, STILL, 1));
  closeLoop(apart.state, ring(16, apart.line[0]));
  const first = xpGot(hold(apart.state, STILL, 1));
  closeLoop(apart.state, ring(80, AT));
  const rest = xpGot(hold(apart.state, STILL, 1));
  assert.ok(first > 0 && rest > 0);
  assert.equal(whole, (first + rest) * ELLIPSIS.togetherXp);
});

test('말줄임표를 남기면 3초 뒤 다시 셋이 되고, 그 안에 셋을 지우면 끝이다', () => {
  const { state, line } = dots();
  line[0].hp = 0;
  line[0].killer = 'pencil';
  hold(state, STILL, ticks(ELLIPSIS.regrow) - 6);
  assert.equal(alive(state), 2);
  assert.equal(line[1].memory.lead, 1);
  hold(state, STILL, 12);
  assert.equal(alive(state), 3);

  const done = dots();
  for (const dot of done.line) {
    dot.hp = 0;
    dot.killer = 'pencil';
    hold(done.state, STILL, 30);
  }
  hold(done.state, STILL, ticks(ELLIPSIS.regrow));
  assert.equal(alive(done.state), 0);
});

/** (0, 0)의 나에게 왼쪽에서 그어 온 곧은 선과, 그 위에 걸친 흘림 글씨 */
function riding() {
  const state = emptyRun({ stage: 'manuscript' });
  state.trail.points = Array.from({ length: 31 }, (_, index) => ({ x: index * 10 - 300, y: 0 }));
  state.trail.length = 300;
  const enemy = spawnEnemy(state, 'cursive', -250, 8);
  return { state, enemy };
}

test('흘림 글씨는 내 선에 닿으면 선을 타고 빠르게 오고, 선이 쉬면 타지 못한다', () => {
  const { state, enemy } = riding();
  updateEnemies(createContext(state, buildGrid(state.enemies)));
  assert.equal(enemy.memory.riding, 1);
  assert.equal(enemy.y, 0);
  assert.ok(Math.abs(enemy.x - (-250 + CURSIVE.ride * TICK)) < 0.01);

  state.trail.cooldown = 1;
  updateEnemies(createContext(state, buildGrid(state.enemies)));
  assert.equal(enemy.memory.riding, undefined);
});

test('선을 타는 흘림 글씨는 고리 밖에 있어도 닫을 때 지워진다. 덧그린 고리에는 아니다', () => {
  const far = ring(40, { x: 100, y: 100 });
  const echoed = riding();
  echoed.enemy.memory.riding = 1;
  eraseEnemies(echoed.state, far, 1, 'echo');
  assert.equal(echoed.enemy.hp, echoed.enemy.maxHp);

  const closed = riding();
  updateEnemies(createContext(closed.state, buildGrid(closed.state.enemies)));
  // '정숙'에 멈춰도 타고 있는 것이다.
  closed.enemy.memory.hushed = 10;
  updateEnemies(createContext(closed.state, buildGrid(closed.state.enemies)));
  closeLoop(closed.state, far);
  assert.ok(closed.enemy.hp <= 0);
});

test('선을 타는 흘림 글씨도 풀에는 느려진다', () => {
  const { state, enemy } = riding();
  state.mods.inkSlow = -0.5;
  updateEnemies(createContext(state, buildGrid(state.enemies)));
  assert.ok(Math.abs(enemy.x - (-250 + (CURSIVE.ride * TICK) / 2)) < 1);
});

test('원고지의 표에 말줄임표 · 흘림 글씨의 정예와 행진이 있다', () => {
  const { events } = stageData('manuscript');
  const elites = events.flatMap((event) =>
    event.type === 'elite' ? [`${event.at / 60} ${event.enemy}`] : [],
  );
  assert.deepEqual(elites, ['2 paren', '6 ellipsis', '11 cursive', '14 paren', '14 cursive']);
  assert.ok(events.some((event) => event.type === 'march' && event.enemy === 'ellipsis'));
});
