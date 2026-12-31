/** 오선지의 최종 보스 메트로놈: 박자 부채 · 행진 · 늘임표와 멈춤. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { METRONOME, WRAP, bossData } from '../src/data/bosses.ts';
import { PLAYER, TICK } from '../src/data/rules.ts';
import { tierRules } from '../src/data/tiers.ts';
import { damageEnemy } from '../src/sim/damage.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { touchesFan } from '../src/sim/geometry.ts';
import type { Enemy, Fan, GameEvent, GameState, Hazard } from '../src/sim/types.ts';
import { LEFT, STILL, emptyRun, hold, lasso, only, waitFor } from './helpers.ts';

const ticks = (seconds: number) => Math.round(seconds / TICK);

function facing(x = 180, tier = 0): { state: GameState; boss: Enemy } {
  const state = emptyRun({ stage: 'staff', tier });
  state.player.invulnerable = Infinity;
  return { state, boss: spawnEnemy(state, 'metronome', x, 0) };
}

const isFan = (hazard: Hazard): hazard is Hazard & { shape: Fan } => hazard.shape.type === 'fan';
const attacks = (events: readonly GameEvent[], attack: string, phase = 'act') =>
  only(events, 'attack').filter((event) => event.attack === attack && event.phase === phase);

/** 부채가 놓이는 순간마다의 시각과 모습 */
function fans(state: GameState, seconds: number): { at: number; fan: Fan; aim: number }[] {
  const found: { at: number; fan: Fan; aim: number }[] = [];
  const seen = new Set<number>();
  for (let tick = 0; tick < ticks(seconds); tick += 1) {
    hold(state, STILL, 1);
    for (const hazard of state.hazards.filter(isFan)) {
      if (seen.has(hazard.id)) continue;
      seen.add(hazard.id);
      const aim = Math.atan2(state.player.y - hazard.y, state.player.x - hazard.x);
      found.push({ at: state.time, fan: hazard.shape, aim });
    }
  }
  return found;
}

/** aim에서 본 가운데의 쪽(-1 · 1) */
const sideOf = ({ fan, aim }: { fan: Fan; aim: number }) => Math.sign(Math.sin(fan.angle - aim));

test('부채꼴은 안과 두 변, 호의 끝까지 닿는다', () => {
  const apex = { x: 0, y: 0 };
  const fan = { angle: 0, half: Math.PI / 6, radius: 100 };
  assert.ok(touchesFan({ x: 50, y: 0 }, 5, apex, fan));
  assert.ok(touchesFan({ x: 104, y: 0 }, 5, apex, fan));
  assert.ok(!touchesFan({ x: 106, y: 0 }, 5, apex, fan));
  assert.ok(!touchesFan({ x: -20, y: 0 }, 5, apex, fan));
  const beside = (off: number) => ({ x: 50 - off / 2, y: 50 * Math.tan(fan.half) + off });
  assert.ok(touchesFan(beside(4), 5, apex, fan));
  assert.ok(!touchesFan(beside(9), 5, apex, fan));
});

test('박자 부채 셋을 이어서 치고, 쪽을 번갈아 비킨다. 가만히 있으면 맞고 반대편은 비어 있다', () => {
  const { state } = facing();
  const found = fans(state, METRONOME.strikeFirst + METRONOME.strikeEvery - 0.5);
  assert.equal(found.length, METRONOME.strikes);
  found.forEach((item, index) => {
    if (index === 0) return;
    assert.equal(sideOf(item), -sideOf(found[index - 1]));
    assert.ok(Math.abs(item.at - found[index - 1].at - METRONOME.strikeGap) < 2 * TICK);
  });
  for (const { fan, aim } of found) {
    const spot = (angle: number) => ({ x: Math.cos(angle) * 150, y: Math.sin(angle) * 150 });
    const apex = { x: 0, y: 0 };
    assert.ok(touchesFan(spot(aim), PLAYER.radius, apex, fan), '제자리는 맞는다');
    const side = Math.sign(Math.sin(fan.angle - aim));
    const away = aim - side * (METRONOME.fanHalf - METRONOME.fanAside + 0.1);
    assert.ok(!touchesFan(spot(away), PLAYER.radius, apex, fan), '반대편으로 조금 옮기면 피한다');
  }
});

test('예고를 보고 0.3초 뒤에 물러나기 시작해도 이어 치는 부채 셋을 모두 피한다', () => {
  for (const angry of [false, true]) {
    for (let far = 120; far <= METRONOME.fanRadius; far += 20) {
      const { state, boss } = facing(far + 60);
      if (angry) boss.hp = boss.maxHp * METRONOME.rageAt - 1;
      for (let tick = 0; state.hazards.length === 0; tick += 1) {
        assert.ok(tick < ticks(METRONOME.strikeFirst) + 2);
        boss.x = far;
        hold(state, STILL, 1);
      }
      state.player.invulnerable = 0;
      const before = hold(state, STILL, ticks(0.3));
      const volley = METRONOME.strikes * METRONOME.strikeGap + METRONOME.fanWarn;
      const events = [...before, ...hold(state, LEFT, ticks(volley))];
      assert.equal(only(events, 'hurt').length, 0, `${far}px ${angry}`);
    }
  }
});

test('부채는 예고가 끝난 뒤에만 아프다', () => {
  // 몸이 닿기 전에 부채에 맞을 만큼 떨어져 선다.
  const { state } = facing(300);
  hold(state, STILL, ticks(METRONOME.strikeFirst) + 1);
  assert.equal(state.hazards.length, 1);
  state.player.invulnerable = 0;
  assert.equal(only(hold(state, STILL, ticks(METRONOME.fanWarn) - 3), 'hurt').length, 0);
  const [hurt] = only(hold(state, STILL, 6), 'hurt');
  assert.deepEqual([hurt.amount, hurt.foe], [METRONOME.fanDamage, 'metronome']);
});

test('행진: 몸의 양옆에서 다섯씩 두 줄. 부른 음표가 많이 남아 있으면 더 부르지 않는다', () => {
  const { state } = facing(400);
  const events = hold(state, STILL, ticks(METRONOME.marchFirst) + 2);
  assert.equal(attacks(events, 'summon').length, 1);
  const notes = state.enemies.filter(({ type }) => type === 'note');
  assert.equal(notes.length, METRONOME.rowLength * 2);
  assert.equal(new Set(notes.map(({ memory }) => memory.row)).size, 2);

  // 두 번째까지는 부르고, 스무 마리가 살아 있으면 세 번째는 부르지 않는다.
  for (const note of notes) note.hp = Infinity;
  const count = () => state.enemies.filter(({ type }) => type === 'note').length;
  for (let tick = 0; tick < ticks(50); tick += 1) {
    hold(state, STILL, 1);
    for (const enemy of state.enemies) if (enemy.type === 'note') enemy.hp = Infinity;
  }
  assert.equal(count(), METRONOME.rowLength * 4);
});

test('늘임표: 치던 것이 끝난 뒤 추를 끝까지 기울이고 2초 멈춘다. 그동안 다른 공격은 없다', () => {
  const { state, boss } = facing();
  waitFor(state, () => boss.phase === 'windup');
  assert.equal(state.hazards.length, 0, '남은 부채가 없다');
  assert.equal(boss.wrap?.open, false);
  const at = { x: boss.x, y: boss.y };
  const warned = hold(state, STILL, ticks(METRONOME.holdWarn) - 2);
  waitFor(state, () => boss.phase === 'act');
  assert.equal(boss.wrap?.open, true);
  const held: GameEvent[] = [];
  let open = 0;
  while (boss.wrap?.open) {
    held.push(...hold(state, STILL, 1));
    open += TICK;
  }
  assert.ok(Math.abs(open - METRONOME.holdTime) < 3 * TICK, `${open}`);
  assert.equal(only([...warned, ...held], 'attack').filter((e) => e.attack !== 'hold').length, 0);
  assert.ok(Math.abs(boss.memory.tilt) > 0.8, '추가 기운 채였다');
  assert.ok(Math.hypot(boss.x - at.x, boss.y - at.y) < 1);
  assert.equal(boss.phase, 'move');
});

test('멈춤: 늘임표에 감싸면 4초 멈추고 더 아프다. 10초에 한 번이다', () => {
  const { state, boss } = facing(300);
  waitFor(state, () => boss.wrap?.open === true);
  const [wrap] = only(lasso(state, boss, 85), 'wrap');
  assert.deepEqual([wrap.wrap, wrap.boss, wrap.held], ['halt', 'metronome', WRAP.halt.hold]);
  assert.equal(state.stats.wraps.halt, 1);
  const before = boss.hp;
  damageEnemy(state, boss, 10, 'pencil');
  assert.equal(before - boss.hp, 10 * WRAP.halt.damageRate);
  const at = { x: boss.x, y: boss.y };
  const events = hold(state, STILL, ticks(WRAP.halt.hold) - 10);
  assert.equal(only(events, 'attack').length, 0);
  assert.deepEqual({ x: boss.x, y: boss.y }, at);
  hold(state, STILL, 20);
  assert.equal(boss.phase, 'move');
  assert.ok((boss.wrap?.cooldown ?? 0) > 5);

  // 걷는 동안에는 통하지 않는다.
  const walking = facing(300);
  hold(walking.state, STILL, 5);
  assert.equal(only(lasso(walking.state, walking.boss, 85), 'wrap').length, 0);
});

test('절반 아래에서는 박자가 빨라지지만 늘임표의 길이는 그대로다', () => {
  const calm = facing();
  const angry = facing();
  angry.boss.hp = angry.boss.maxHp * 0.4;
  const [slow, fast] = [calm, angry].map(({ state }) => fans(state, 7));
  const gap = (found: typeof slow) => found[1].at - found[0].at;
  assert.ok(Math.abs(gap(slow) / gap(fast) - METRONOME.rageHaste) < 0.06);
  assert.ok(fast.length > slow.length);
  waitFor(angry.state, () => angry.boss.phase === 'act');
  assert.ok(Math.abs(angry.boss.timer - METRONOME.holdTime) < 2 * TICK);
});

test('덧칠 4단계는 메트로놈의 간격도 줄인다', () => {
  const { state, boss } = facing(180, 4);
  waitFor(state, () => boss.memory.strikes > 0);
  const every = METRONOME.strikeEvery * (1 + tierRules(4).bossInterval);
  assert.ok(Math.abs(boss.memory.strike - every) < 2 * TICK);
});

test('메트로놈을 잡으면 오선지에서 이긴다. 1지면에서는 최종 보스가 아니다', () => {
  for (const stage of ['staff', 'grid'] as const) {
    const state = emptyRun({ stage });
    const boss = spawnEnemy(state, 'metronome', 500, 0);
    assert.equal(boss.hp, bossData('metronome').hp);
    boss.hp = 0;
    hold(state, STILL, 1);
    assert.equal(state.status, stage === 'staff' ? 'won' : 'running');
  }
});
