/** 원고지의 새 적: 괄호 벗기기와 느낌표의 불. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BANG } from '../src/data/enemies.ts';
import { NEAT } from '../src/data/habits.ts';
import { TICK } from '../src/data/rules.ts';
import type { Archive } from '../src/app/archive.ts';
import { defaultProfile } from '../src/app/profile.ts';
import { screenData } from '../src/app/screen-data.ts';
import type { StageId } from '../src/data/schema.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { closeLoop } from '../src/sim/systems/lasso.ts';
import type { GameState, Point } from '../src/sim/types.ts';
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
