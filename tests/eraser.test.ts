/** 지우개: 적 탄만 지우고, 문질러 밀어내고, 완성형은 가루를 남기거나 큰 적을 따라간다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK } from '../src/data/rules.ts';
import { weaponData } from '../src/data/weapons.ts';
import { ERASER } from '../src/data/weapon-rules.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import { weaponStats } from '../src/sim/weapon-stats.ts';
import type { Branch, GameState } from '../src/sim/types.ts';
import { emptyRun, hold, only, STILL } from './helpers.ts';

function armed(level = 1, evolution: Branch | null = null): GameState {
  const state = emptyRun();
  state.weapons = [{ ...newWeapon('eraser'), level, evolution }];
  state.player.invulnerable = 99;
  return state;
}

const zonesOf = (state: GameState, kind: string) => state.zones.filter((z) => z.kind === kind);

function bullet(state: GameState, x: number, y: number) {
  return addHazard(state, {
    owner: 'pin',
    x,
    y,
    shape: { type: 'circle', radius: 6 },
    damage: 5,
    life: 5,
    isBullet: true,
  });
}

test('닿은 적 탄은 지우고 예고와 웅덩이는 남긴다', () => {
  const state = armed();
  bullet(state, 100, 0);
  const warned = addHazard(state, {
    owner: 'spill',
    x: 100,
    y: 0,
    shape: { type: 'circle', radius: 40 },
    damage: 5,
    life: 5,
    warn: 3,
  });
  const puddle = addHazard(state, {
    owner: 'spill',
    x: 100,
    y: 0,
    shape: { type: 'circle', radius: 40 },
    damage: 5,
    life: 5,
  });
  const events = hold(state, STILL, 60);
  assert.equal(only(events, 'erase').length, 1);
  assert.deepEqual(
    state.hazards.map((item) => item.id),
    [warned.id, puddle.id],
  );
});

test('문지르는 동안 피해를 주며 나에게서 밀어낸다', () => {
  const state = armed();
  const enemy = spawnEnemy(state, 'blot', 120, 0);
  enemy.hp = enemy.maxHp = 1000;
  enemy.speed = 0;
  hold(state, STILL, 60);
  assert.ok((state.stats.damage.eraser ?? 0) >= 3 * weaponData('eraser').levels[0].damage!);
  assert.ok(enemy.x > 130, String(enemy.x));
});

test('두 개면 서로 다른 것을 문지르고, 사거리 밖은 두지 않는다', () => {
  const state = armed(3);
  const near = spawnEnemy(state, 'dust', 90, 0);
  const other = spawnEnemy(state, 'dust', -110, 0);
  spawnEnemy(state, 'dust', 400, 400);
  hold(state, STILL, 1);
  const aimed = zonesOf(state, 'eraser').map((zone) => zone.memory.target);
  assert.deepEqual(aimed.sort(), [near.id, other.id].sort());
});

test('가루 위의 적은 느려지고 닳는다. 겹쳐도 한 번씩이다', () => {
  const state = armed(5, 'A');
  const enemy = spawnEnemy(state, 'blot', 100, 0);
  enemy.hp = enemy.maxHp = 10000;
  hold(state, STILL, 40);
  assert.ok(zonesOf(state, 'crumbs').length > 0);
  state.weapons = [];
  state.zones = [zonesOf(state, 'crumbs')[0]];
  const crumbs = state.zones[0];
  crumbs.life = 10;
  state.zones.push({ ...crumbs, id: 999 });
  Object.assign(enemy, {
    x: crumbs.x,
    y: crumbs.y,
    px: crumbs.x,
    py: crumbs.y,
    push: { x: 0, y: 0 },
  });
  enemy.memory.crumbs = 0;
  const hp = enemy.hp;
  const x = enemy.x;
  hold(state, STILL, 1);
  assert.equal(hp - enemy.hp, ERASER.dustDamage);
  const slowed = x - enemy.x;
  assert.ok(Math.abs(slowed - enemy.speed * (1 - ERASER.dustSlow) * TICK) < 1e-9, String(slowed));
});

test('모래 지우개는 하나로 합쳐 보스를 따라다니고 개수 도구를 받지 않는다', () => {
  const state = armed(5, 'B');
  state.mods.count = 2;
  assert.equal(weaponStats(state.weapons[0], state.mods).count, 1);
  spawnEnemy(state, 'dust', 60, 0);
  const boss = spawnEnemy(state, 'crumple', -250, 0);
  boss.speed = 0;
  hold(state, STILL, 120);
  const [zone, ...rest] = zonesOf(state, 'eraser');
  assert.equal(rest.length, 0);
  assert.equal(zone.memory.target, boss.id);
  assert.equal(zone.memory.rubbing, 1);
  assert.ok(boss.hp < boss.maxHp);
});
