import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSSES, SPILL } from '../src/data/bosses.ts';
import { CHARACTERS, characterData } from '../src/data/characters.ts';
import { BOX, QUIZ } from '../src/data/events.ts';
import { PAINT, PROOF, QUICK } from '../src/data/habits.ts';
import { META } from '../src/data/meta.ts';
import { passiveData } from '../src/data/passives.ts';
import { LOOP, TICK } from '../src/data/rules.ts';
import { defaultProfile } from '../src/app/profile.ts';
import { parseProfile } from '../src/app/profile-parse.ts';
import { isUnlocked } from '../src/app/unlocks.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { isChecked, loopBossDamage, loopCooldown, loopDamage, step } from '../src/sim/index.ts';
import { computeMods } from '../src/sim/mods.ts';
import type { CharacterId, Enemy, GameState, PassiveId } from '../src/sim/types.ts';
import { RIGHT, STILL, emptyRun, hold, lasso, only, travel } from './helpers.ts';

const ticks = (seconds: number) => Math.round(seconds / TICK);
/** 선 600px로 닫히는 네모의 반 변 */
const HALF = 70;

function tough(state: GameState, x: number, y: number): Enemy {
  const enemy = spawnEnemy(state, 'dust', x, y);
  enemy.hp = enemy.maxHp = 1e9;
  enemy.stun = Infinity;
  return enemy;
}

function runAs(characterId: CharacterId): GameState {
  const state = emptyRun({ characterId });
  state.player.invulnerable = Infinity;
  return state;
}

/** 도구를 끝까지 든 판 */
function carrying(state: GameState, ids: readonly PassiveId[]): GameState {
  state.passives = ids.map((id) => ({ id, level: passiveData(id).maxLevel }));
  state.mods = computeMods(state.config, state.passives);
  return state;
}

test('새 캐릭터 셋은 도장으로 열리고, 이미 찍은 사람은 바로 열린다', () => {
  const wanted = [
    ['painter', 'bigLoop'],
    ['prankster', 'hundredLoops'],
    ['proofreader', 'won'],
  ] as const;
  for (const [id, stamp] of wanted) {
    const profile = defaultProfile();
    assert.equal(isUnlocked(profile, characterData(id)), false);
    const old = JSON.stringify({ ...profile, version: 1, stamps: [stamp], character: id });
    const read = parseProfile(old);
    assert.equal(isUnlocked(read, characterData(id)), true, id);
    assert.equal(read.character, id);
  }
});

test('덧칠: 닫은 자리에 물감이 남아 잠시 뒤 마르고, 두 장까지만 남는다', () => {
  const state = runAs('painter');
  const places = [0, 300, 600].map((x) => {
    lasso(state, { x, y: 0 }, HALF);
    hold(state, STILL, ticks(loopCooldown(state)) + 1);
    return x;
  });
  assert.equal(state.pools.length, PAINT.most);
  // 가장 오래된 첫 장이 말랐다.
  assert.ok(state.pools.every((pool) => pool.points.every((point) => point.x > places[0] + 100)));
  hold(state, STILL, ticks(PAINT.hold));
  assert.equal(state.pools.length, 0);
});

test('덧칠: 위의 적은 초당 올가미 피해의 일부를 입고, 겹쳐도 한 번만이다', () => {
  const state = runAs('painter');
  lasso(state, { x: 0, y: 0 }, HALF);
  state.pools.push({ ...state.pools[0] });
  const inside = tough(state, 0, 0);
  const outside = tough(state, 400, 0);
  const boss = spawnEnemy(state, 'crumple', 20, 20);
  boss.stun = Infinity;
  const before = boss.hp;
  hold(state, STILL, ticks(1));
  const dealt = inside.maxHp - inside.hp;
  const expected = loopDamage(state) * PAINT.rate;
  assert.ok(Math.abs(dealt - expected) < expected * 0.05, `${dealt} ≈ ${expected}`);
  assert.equal(outside.hp, outside.maxHp);
  const hurt = loopBossDamage(state) * PAINT.bossRate;
  assert.ok(Math.abs(before - boss.hp - hurt) < hurt * 0.05);
  assert.ok((state.stats.damage.paint ?? 0) > 0);
});

test('덧칠: 물감으로 지운 것은 올가미 처치가 아니라 바닥에 경험치를 남긴다', () => {
  const state = runAs('painter');
  lasso(state, { x: 0, y: 0 }, HALF);
  const foe = spawnEnemy(state, 'dust', -40, -40);
  foe.stun = Infinity;
  foe.hp = 0.1;
  const events = hold(state, STILL, ticks(PAINT.every) + 1);
  const [kill] = only(events, 'kill');
  assert.equal(kill.source, 'paint');
  assert.equal(state.stats.loopKills, 0);
});

test('잽싸게: 선이 짧고 재사용이 빠르며, 재사용은 아래 끝 밑으로 가지 않는다', () => {
  const state = runAs('prankster');
  assert.equal(state.trail.maxLength, LOOP.length * QUICK.length);
  assert.equal(loopCooldown(state), QUICK.cooldown);
  carrying(state, ['blotter']);
  assert.equal(loopCooldown(state), QUICK.floor);
  travel(state, RIGHT, 500);
  assert.equal(state.trail.length, LOOP.length * QUICK.length);
  // 다른 캐릭터는 아래 끝이 없다.
  const clerk = carrying(runAs('clerk'), ['blotter']);
  assert.ok(loopCooldown(clerk) > QUICK.floor);
});

test('잽싸게: 가장 빠르게 작은 고리를 이어 그어도 무적이 끊긴다', () => {
  const meta = Object.fromEntries(META.map((item) => [item.id, item.maxLevel]));
  for (const radius of [28, 30, 34, 40]) {
    const state = emptyRun({ characterId: 'prankster', meta });
    carrying(state, ['blotter', 'shoes', 'inkwell']);
    const speed = 200 * (1 + state.mods.speed);
    let angle = 0;
    let loops = 0;
    let open = true;
    for (let tick = 0; tick < ticks(12); tick += 1) {
      angle += (speed * TICK) / radius;
      step(state, { x: Math.cos(angle), y: Math.sin(angle) });
      if (only(state.events, 'loop').length > 0) {
        assert.ok(open, `${radius}: 무적인 채 다음 고리가 닫혔다`);
        assert.equal(state.player.invulnerable, QUICK.invulnerable);
        loops += 1;
        open = false;
      }
      if (state.player.invulnerable <= 0) open = true;
    }
    assert.ok(loops >= 5, `${radius}: 고리 ${loops}번`);
  }
});

/** 손으로 그리면 둘레를 꼭 맞춰 돌지 못한다. 남겨 두는 여유 */
const HAND_SLACK = 1.1;

test('모든 캐릭터가 도구 없이 기본 선으로 감쌀 것을 모두 감쌀 수 있다', () => {
  const targets: [string, number][] = [
    ['빈칸 한 칸', 8 * QUIZ.half],
    ['웅덩이', Math.PI * 2 * SPILL.puddleRadius],
    ['낙서 상자', Math.PI * 2 * BOX.radius],
    ...BOSSES.map(({ id, radius }): [string, number] => [id, Math.PI * 2 * radius]),
  ];
  for (const { id } of CHARACTERS) {
    const line = runAs(id).trail.maxLength + LOOP.reach;
    for (const [name, around] of targets) {
      assert.ok(line >= around * HAND_SLACK, `${id}: ${name} 둘레 ${around.toFixed(0)} > ${line}`);
    }
  }
});

test('교정 표시: 선에 닿은 적에게 ✓가 붙고 잠시 뒤 사라진다', () => {
  const state = runAs('proofreader');
  const touched = tough(state, 40, 0);
  const apart = tough(state, 40, 200);
  travel(state, RIGHT, 100);
  assert.ok(isChecked(touched, state.time));
  assert.ok(!isChecked(apart, state.time));
  state.trail.points = [{ x: state.player.x, y: state.player.y }];
  state.trail.length = 0;
  hold(state, STILL, ticks(PROOF.hold) + 1);
  assert.ok(!isChecked(touched, state.time));
});

test('교정 표시: ✓가 붙은 적을 올가미로 지우면 경험치가 두 배이고, 형광펜과 겹쳐도 두 배다', () => {
  const xpFor = (checked: boolean, marked: boolean) => {
    const state = runAs('proofreader');
    const foe = spawnEnemy(state, 'dust', 0, 0);
    Object.assign(foe, { stun: Infinity, xp: 2, marked: marked ? 9 : 0 });
    if (checked) foe.memory.checked = 99;
    state.player.xpNeed = 1e9;
    const events = lasso(state, { x: 0, y: 0 }, HALF);
    assert.equal(only(events, 'proof').length, checked ? 1 : 0);
    return state.player.xp;
  };
  const plain = xpFor(false, false);
  assert.equal(plain, 2 * LOOP.xpRate);
  assert.equal(xpFor(true, false), plain * PROOF.xpRate);
  assert.equal(xpFor(false, true), plain * LOOP.markedXpRate);
  assert.equal(xpFor(true, true), plain * Math.max(LOOP.markedXpRate, PROOF.xpRate));
});
