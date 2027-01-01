/** 테이프: 한 번만 붙고, 보스는 붙지 않고, 정예는 절반. 완성형과 테이프 · 지우개의 도장. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { weaponData } from '../src/data/weapons.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import { addZone, spawnEnemy } from '../src/sim/entities.ts';
import type { Branch, Enemy, GameState } from '../src/sim/types.ts';
import { emptyRun, hold, lasso, only, STILL } from './helpers.ts';

function armed(level = 1, evolution: Branch | null = null): GameState {
  const state = emptyRun();
  state.weapons = [{ ...newWeapon('tape'), level, evolution }];
  state.player.invulnerable = 99;
  return state;
}

function frozen(state: GameState, type: 'blot' | 'crumple', x: number, y: number): Enemy {
  const enemy = spawnEnemy(state, type, x, y);
  enemy.hp = enemy.maxHp = 10000;
  enemy.speed = 0;
  return enemy;
}

/** 테이프 하나를 붙여 놓는다. 무리를 고르지 않고 자리를 정해 둔다. */
function strip(state: GameState, x: number, memory: Record<string, number> = {}) {
  const zone = addZone(state, {
    weapon: 'tape',
    kind: 'tape',
    x,
    y: -100,
    shape: { type: 'band', angle: Math.PI / 2, length: 200, width: 26 },
    damage: 6,
    life: 2.5,
  });
  Object.assign(zone.memory, { hold: 1, chain: 0, snap: 0, ...memory });
  return zone;
}

test('무리와 나 사이에 가로막게 붙인다', () => {
  const state = armed();
  frozen(state, 'blot', 200, 0);
  hold(state, STILL, 1);
  const [zone] = state.zones;
  assert.equal(zone.kind, 'tape');
  assert.ok(zone.shape.type === 'band');
  assert.ok(Math.abs(Math.abs(zone.shape.angle) - Math.PI / 2) < 1e-9);
  assert.ok(zone.x > 40 && zone.x < 200, String(zone.x));
});

test('한 테이프에는 한 번만 붙고, 정예는 절반, 보스는 붙지 않는다', () => {
  const state = emptyRun();
  strip(state, 100);
  const normal = frozen(state, 'blot', 100, -50);
  const elite = frozen(state, 'blot', 100, 40);
  elite.rank = 'elite';
  const boss = frozen(state, 'crumple', 100, 0);
  hold(state, STILL, 1);
  assert.ok(Math.abs(normal.stun - 1) < 1e-9);
  assert.ok(Math.abs(elite.stun - 0.5) < 1e-9);
  assert.deepEqual([boss.stun, boss.hp], [0, boss.maxHp]);
  hold(state, STILL, 90);
  assert.equal(normal.stun, 0);
  assert.equal(normal.maxHp - normal.hp, 6);
});

test('양면테이프는 붙은 적에게 닿은 적에게 한 번만 옮는다', () => {
  const state = emptyRun();
  strip(state, 100, { chain: 1 });
  // 첫째만 띠를 밟는다. 둘째는 첫째에, 셋째는 둘째에 닿아 있다.
  const first = frozen(state, 'blot', 112, 0);
  const second = frozen(state, 'blot', 112 + first.radius * 2 - 2, 0);
  const third = frozen(state, 'blot', second.x + second.radius * 2 - 2, 0);
  hold(state, STILL, 3);
  assert.ok(second.stun > 0, '닿은 적');
  assert.equal(third.stun, 0, '옮겨 붙은 적에게서는 옮지 않는다');
});

test('박스 테이프는 떼어질 때 붙었던 적을 모두 다치게 한다', () => {
  const state = emptyRun();
  const snap = weaponData('tape').evolutions!.B.stats.snap!;
  const zone = strip(state, 100, { snap });
  const enemy = frozen(state, 'blot', 100, 0);
  const events = hold(state, STILL, 160);
  assert.equal(only(events, 'peel').length, 1);
  assert.equal(enemy.maxHp - enemy.hp, zone.damage + snap);
  assert.equal(state.zones.length, 0);
});

test('붙은 적 열 마리를 올가미 한 번에 지우면 도장이 찍힌다', () => {
  const state = emptyRun();
  for (let index = 0; index < 10; index += 1) {
    const enemy = spawnEnemy(state, 'dust', 60 + (index % 5) * 12, Math.floor(index / 5) * 12);
    enemy.speed = 0;
    enemy.memory.taped = 99;
  }
  const events = lasso(state, { x: 90, y: 0 });
  assert.equal(state.stats.stuckBest, 10);
  assert.ok(only(events, 'stamp').some((event) => event.stamp === 'stuck'));
});

test('지우개로 지운 것을 세어 도장을 찍는다', () => {
  const state = emptyRun();
  state.stats.rubbed = 299;
  state.weapons = [newWeapon('eraser')];
  const enemy = spawnEnemy(state, 'dust', 80, 0);
  enemy.hp = 1;
  const events = hold(state, STILL, 60);
  assert.equal(state.stats.rubbed, 300);
  assert.ok(only(events, 'stamp').some((event) => event.stamp === 'crumbs'));
});
