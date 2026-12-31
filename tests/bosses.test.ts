/** 보스의 패턴과 승리. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSSES, CRUMPLE, SHREDDER, SPILL } from '../src/data/bosses.ts';
import { addHazard, spawnEnemy } from '../src/sim/entities.ts';
import { damageEnemy } from '../src/sim/damage.ts';
import { BOSS_DEFS } from '../src/sim/bosses/index.ts';
import { loopBossDamage } from '../src/sim/index.ts';
import type { BossId, Enemy, FoeId, GameState } from '../src/sim/types.ts';
import { CLIP, PIN } from '../src/data/enemies.ts';
import { STILL, emptyRun, hold, only, travel } from './helpers.ts';

function facing(id: BossId, x: number, time = 0): { state: GameState; boss: Enemy } {
  const state = emptyRun();
  state.time = time;
  state.player.invulnerable = Infinity;
  return { state, boss: spawnEnemy(state, id, x, 0) };
}

const seconds = (value: number) => Math.round(value * 60);

test('보스 셋은 데이터와 동작이 짝을 이루고 시간 배율을 받지 않는다', () => {
  assert.deepEqual(BOSSES.map((boss) => boss.id).sort(), BOSS_DEFS.map((def) => def.id).sort());
  for (const data of BOSSES) {
    const { boss } = facing(data.id, 500, 900);
    assert.equal(boss.rank, 'boss');
    assert.equal(boss.hp, data.hp);
    assert.equal(boss.damage, data.damage);
  }
});

test('구겨진 뭉치는 예고선을 긋고 굴러 돌진한 뒤 조각을 뿌린다', () => {
  const { state, boss } = facing('crumple', 300);
  hold(state, STILL, seconds(CRUMPLE.walk) + 2);
  assert.equal(boss.phase, 'windup');
  assert.ok(boss.warning);
  const from = boss.x;
  hold(state, STILL, seconds(CRUMPLE.windup) - 3);
  assert.equal(boss.x, from);
  hold(state, STILL, seconds(CRUMPLE.windup + CRUMPLE.dashTime));
  assert.equal(boss.warning, null);
  assert.ok(boss.x < from - 300);
  const scraps = state.hazards.filter((hazard) => hazard.owner === 'crumple' && hazard.isBullet);
  assert.equal(scraps.length, CRUMPLE.scraps);
});

test('쏟아진 잉크는 예고한 뒤 웅덩이를 깔고 방울을 부른다', () => {
  const { state } = facing('spill', 400);
  hold(state, STILL, seconds(SPILL.puddleFirst) + 2);
  const puddles = state.hazards.filter((hazard) => hazard.owner === 'spill');
  assert.equal(puddles.length, SPILL.puddles);
  assert.ok(puddles.every((hazard) => hazard.warn > 0 && !hazard.isBullet));
  assert.ok(puddles.some((hazard) => hazard.x === 0 && hazard.y === 0));
  // 예고가 끝나기 전에는 아프지 않고, 켜진 뒤에는 아프다.
  state.player.invulnerable = 0;
  assert.equal(only(hold(state, STILL, seconds(SPILL.puddleWarn) - 6), 'hurt').length, 0);
  assert.ok(only(hold(state, STILL, 12), 'hurt').length > 0);
  state.player.invulnerable = Infinity;
  hold(state, STILL, seconds(SPILL.summonFirst));
  assert.ok(state.enemies.filter((enemy) => enemy.type === 'blot').length >= SPILL.summons);
});

test('파쇄기는 빨아들여 플레이어와 선을 끌고 간다', () => {
  const { state, boss } = facing('shredder', 700);
  hold(state, STILL, seconds(SHREDDER.walk + SHREDDER.windup) + 3);
  assert.equal(boss.pose, 'suck');
  const before = state.player.x;
  hold(state, STILL, 60);
  assert.ok(state.player.x > before + SHREDDER.pull * 0.9);
  const head = state.trail.points[state.trail.points.length - 1];
  assert.ok(Math.abs(head.x - state.player.x) < 1e-9);
  // 플레이어가 달리면 벗어날 수 있다.
  const from = state.player.x;
  travel(state, { x: -1, y: 0 }, 100);
  assert.ok(state.player.x < from);
  hold(state, STILL, seconds(SHREDDER.suckTime));
  assert.equal(boss.pose, undefined);
});

test('파쇄기의 칼날 띠는 예고한 뒤 자리를 지나가고, 절반 아래에서는 더 자주 더 많이 온다', () => {
  const first = (rage: boolean) => {
    const { state, boss } = facing('shredder', 700);
    if (rage) boss.hp = boss.maxHp * 0.4;
    let ticks = 0;
    while (state.hazards.length === 0) {
      hold(state, STILL, 1);
      ticks += 1;
    }
    return { state, ticks, blades: [...state.hazards] };
  };
  const calm = first(false);
  const angry = first(true);
  assert.equal(calm.blades.length, SHREDDER.blades);
  assert.equal(angry.blades.length, SHREDDER.rageBlades);
  assert.ok(angry.ticks < calm.ticks);
  assert.ok(calm.blades.every((hazard) => hazard.shape.type === 'band' && hazard.warn > 0));
  calm.state.player.invulnerable = 0;
  assert.ok(only(hold(calm.state, STILL, seconds(SHREDDER.bladeWarn) + 2), 'hurt').length > 0);
});

test('보스는 멈칫하지 않고, 올가미는 절반만 들어간다', () => {
  const { state, boss } = facing('crumple', 60);
  damageEnemy(state, boss, 10, 'stapler', { stun: 1, push: 100 });
  assert.equal(boss.stun, 0);
  assert.deepEqual(boss.push, { x: 0, y: 0 });
  boss.stun = Infinity;
  boss.y = 60;
  const events = [
    travel(state, { x: 1, y: 0 }, 125),
    travel(state, { x: 0, y: 1 }, 125),
    travel(state, { x: -1, y: 0 }, 125),
    travel(state, { x: 0, y: -1 }, 125),
  ].flat();
  const hit = only(events, 'hit').find((event) => event.source === 'loop');
  assert.equal(hit?.amount, loopBossDamage(state));
});

test('보스를 잡으면 기록과 골드가 남고 그 보스의 탄이 사라진다', () => {
  const { state, boss } = facing('crumple', 300);
  state.hazards.push({
    id: 999,
    owner: 'crumple',
    x: 500,
    y: 500,
    px: 500,
    py: 500,
    vx: 0,
    vy: 0,
    shape: { type: 'circle', radius: 5 },
    damage: 1,
    warn: 0,
    warnTotal: 0,
    life: 9,
    isBullet: true,
  });
  damageEnemy(state, boss, boss.hp, 'pencil');
  const events = hold(state, STILL, 1);
  assert.deepEqual(state.stats.bosses, ['crumple']);
  assert.equal(state.stats.bonusGold, 50);
  assert.equal(state.hazards.length, 0);
  assert.deepEqual(
    only(events, 'boss').map((event) => event.phase),
    ['down'],
  );
  assert.equal(state.status, 'running');
});

test('파쇄기를 잡으면 이긴다. 같은 틱에 죽었으면 진다', () => {
  const win = facing('shredder', 300);
  damageEnemy(win.state, win.boss, win.boss.hp, 'loop');
  const events = hold(win.state, STILL, 1);
  assert.equal(win.state.status, 'won');
  assert.equal(only(events, 'end')[0].result, 'won');
  assert.equal(win.state.stats.bonusGold, 200);

  const lose = facing('shredder', 300);
  lose.state.player.invulnerable = 0;
  lose.state.player.hp = 1;
  addHazard(lose.state, {
    owner: 'pin',
    x: 0,
    y: 0,
    shape: { type: 'circle', radius: 5 },
    damage: 5,
    life: 1,
  });
  damageEnemy(lose.state, lose.boss, lose.boss.hp, 'loop');
  hold(lose.state, STILL, 1);
  assert.equal(lose.state.status, 'dead');
});

test('적의 공격은 예고와 시작을 이벤트로 알린다', () => {
  const heard = (id: FoeId, x: number, time: number) => {
    const state = emptyRun();
    state.player.invulnerable = Infinity;
    spawnEnemy(state, id, x, 0);
    return only(hold(state, STILL, seconds(time)), 'attack').map(
      ({ attack, phase }) => `${attack}:${phase}`,
    );
  };
  const { walk, windup, dashTime } = CRUMPLE;
  assert.deepEqual(heard('crumple', 300, walk + windup + dashTime + 0.1), [
    'dash:warn',
    'dash:act',
    'scatter:act',
  ]);
  assert.deepEqual(heard('clip', 200, CLIP.windup + 0.1), ['dash:warn', 'dash:act']);
  assert.deepEqual(heard('pin', 220, PIN.interval + 0.1), ['shot:act']);

  const spill = heard('spill', 400, SPILL.puddleFirst + SPILL.puddleWarn + 0.1);
  assert.deepEqual(spill, [
    ...Array.from({ length: SPILL.puddles }, () => 'puddle:warn'),
    ...Array.from({ length: SPILL.puddles }, () => 'puddle:act'),
  ]);
  assert.ok(heard('spill', 400, SPILL.summonFirst + 0.1).includes('summon:act'));

  const shredder = heard('shredder', 500, SHREDDER.walk + SHREDDER.windup + 0.1);
  for (const name of ['blade:warn', 'blade:act', 'suck:warn', 'suck:act']) {
    assert.ok(shredder.includes(name), name);
  }
});
