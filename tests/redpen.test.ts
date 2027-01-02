/** 원고지의 최종 보스 빨간 펜: 밑줄 · 동그라미 치기와 뚜껑 닫기 · 글씨 부르기 · 화남. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REDPEN, WRAP, bossData } from '../src/data/bosses.ts';
import { LOOP, PLAYER, TICK } from '../src/data/rules.ts';
import { stageData } from '../src/data/stages/index.ts';
import { tierRules } from '../src/data/tiers.ts';
import { damageEnemy } from '../src/sim/damage.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import type {
  CharacterId,
  Enemy,
  GameEvent,
  GameState,
  Hazard,
  Input,
  Point,
} from '../src/sim/types.ts';
import {
  DOWN,
  LEFT,
  RIGHT,
  STILL,
  UP,
  emptyRun,
  hold,
  lasso,
  only,
  travel,
  waitFor,
} from './helpers.ts';

const ticks = (seconds: number) => Math.round(seconds / TICK);

function facing(x = 300, tier = 0, characterId = 'clerk' as CharacterId) {
  const state = emptyRun({ stage: 'manuscript', tier, characterId });
  state.player.invulnerable = Infinity;
  return { state, boss: spawnEnemy(state, 'redpen', x, 0) };
}

const circles = (state: GameState): Hazard[] =>
  state.hazards.filter(({ attack }) => attack === 'circle');

/** 겨누기를 마치고 원을 그리기 시작할 때까지 */
function drawing(x = 300, characterId?: CharacterId): { state: GameState; boss: Enemy } {
  const run = facing(x, 0, characterId);
  waitFor(run.state, () => run.boss.phase === 'act');
  return run;
}

test('원고지의 15분 상대는 빨간 펜이고, 잡으면 이긴다', () => {
  const stage = stageData('manuscript');
  assert.equal(stage.finalBoss, 'redpen');
  assert.ok(stage.events.some((e) => e.type === 'boss' && e.boss === 'redpen' && e.at === 900));
  const { state, boss } = facing();
  assert.equal(boss.hp, bossData('redpen').hp);
  boss.hp = 0;
  hold(state, STILL, 1);
  assert.equal(state.status, 'won');
});

test('밑줄: 원고지 줄을 따라 띠 둘. 하나는 내 줄이고 예고 뒤에만 아프다', () => {
  const { state } = facing(500);
  state.player.y = 71;
  waitFor(state, () => state.hazards.length > 0);
  const bands = state.hazards.filter(({ attack }) => attack === 'underline');
  assert.equal(bands.length, 2);
  const rows = bands.map(({ y }) => y);
  assert.ok(rows.every((y) => (y - REDPEN.rowMiddle) % REDPEN.rowPitch === 0));
  assert.ok(Math.abs(rows[0] - 71) <= REDPEN.rowPitch / 2);
  assert.equal(Math.abs(rows[1] - rows[0]), REDPEN.underlineApart);
  state.player.invulnerable = 0;
  assert.equal(only(hold(state, STILL, ticks(REDPEN.underlineWarn) - 3), 'hurt').length, 0);
  const [hurt] = only(hold(state, STILL, 6), 'hurt');
  assert.deepEqual([hurt.amount, hurt.foe], [REDPEN.underlineDamage, 'redpen']);
});

test('동그라미: 시작한 자리에 고정되고, 다 닫혀야 안이 아프다. 그동안 펜은 선다', () => {
  const { state, boss } = facing(700);
  waitFor(state, () => boss.phase === 'windup');
  const [circle] = circles(state);
  assert.deepEqual([circle.x, circle.y], [state.player.x, state.player.y]);
  assert.equal(circle.shape.type === 'circle' && circle.shape.radius, REDPEN.circleRadius);
  assert.equal(boss.wrap?.open, false, '겨누는 동안에는 통하지 않는다');
  const at = { x: boss.x, y: boss.y };
  // 원만 본다.
  state.hazards = circles(state);
  state.enemies = [boss];
  state.player.invulnerable = 0;
  const events = hold(state, STILL, ticks(REDPEN.aim + REDPEN.draw) - 4);
  assert.equal(only(events, 'hurt').length, 0);
  assert.deepEqual({ x: boss.x, y: boss.y }, at);
  const [hurt] = only(hold(state, STILL, 8), 'hurt');
  assert.deepEqual([hurt.amount, hurt.foe], [REDPEN.circleDamage, 'redpen']);
});

test('밖으로 걸어 나가면 원을 피한다(화나서 두 겹이어도)', () => {
  for (const ratio of [1, 0.4]) {
    const { state, boss } = facing(600);
    boss.hp = boss.maxHp * ratio;
    waitFor(state, () => boss.phase === 'windup');
    state.hazards = circles(state);
    state.enemies = [boss];
    state.player.invulnerable = 0;
    const events = hold(state, LEFT, ticks(REDPEN.aim + REDPEN.draw + 0.5));
    assert.equal(only(events, 'hurt').length, 0, `${ratio}`);
  }
});

test('뚜껑 닫기: 그리는 동안 감싸면 원이 지워지고 4초 멈춘다. 더 아프고 10초에 한 번이다', () => {
  const { state, boss } = drawing();
  assert.equal(boss.wrap?.open, true);
  const [wrap] = only(lasso(state, boss, 85), 'wrap');
  assert.deepEqual([wrap.wrap, wrap.boss, wrap.held], ['cap', 'redpen', WRAP.cap.hold]);
  assert.equal(state.stats.wraps.cap, 1);
  assert.equal(circles(state).length, 0);
  assert.equal(boss.phase, 'move');
  const before = boss.hp;
  damageEnemy(state, boss, 10, 'pencil');
  assert.equal(before - boss.hp, 10 * WRAP.cap.damageRate);
  state.hazards = [];
  const at = { x: boss.x, y: boss.y };
  const events = hold(state, STILL, ticks(WRAP.cap.hold) - 10);
  assert.equal(only(events, 'attack').length, 0);
  assert.deepEqual({ x: boss.x, y: boss.y }, at);
  hold(state, STILL, 20);
  assert.ok((boss.wrap?.cooldown ?? 0) > 5);
});

test('걷거나 겨누는 펜은 감싸도 통하지 않는다', () => {
  const walking = facing(300);
  hold(walking.state, STILL, 5);
  assert.equal(only(lasso(walking.state, walking.boss, 85), 'wrap').length, 0);
  const aiming = facing(400);
  waitFor(aiming.state, () => aiming.boss.phase === 'windup');
  assert.equal(only(lasso(aiming.state, aiming.boss, 85), 'wrap').length, 0);
  assert.equal(circles(aiming.state).length, 1);
});

/** 펜 둘레를 실제로 걸어 네모를 그린다. 선은 빈 채로 시작한다. */
function walkAround(state: GameState, boss: Point, half: number): GameEvent[] {
  Object.assign(state.player, { x: boss.x - half, y: boss.y });
  state.trail.points = [{ x: state.player.x, y: state.player.y }];
  state.trail.length = 0;
  const legs: [Input, number][] = [
    [UP, half],
    [RIGHT, half * 2],
    [DOWN, half * 2],
    [LEFT, half * 2],
    [UP, half + 12],
  ];
  return legs.flatMap(([input, pixels]) => travel(state, input, pixels));
}

test('도구 없이 기본 선으로 그리는 동안 빨간 펜을 감쌀 수 있다', () => {
  const half = bossData('redpen').radius + PLAYER.radius + 3;
  assert.ok(half * 8 < LOOP.length, '둘레가 기본 선보다 짧다');
  assert.ok((half * 8) / PLAYER.speed < REDPEN.draw, '그리는 동안 돌 수 있다');
  // 서기의 선은 더 길다. 덤이 없는 화가로 본다.
  const { state, boss } = drawing(300, 'painter');
  assert.equal(state.trail.maxLength, LOOP.length);
  const events = walkAround(state, boss, half);
  assert.equal(only(events, 'wrap')[0]?.wrap, 'cap');
});

test('글씨 부르기: 괄호 둘과 흘림 글씨 둘. 부른 것이 8개 살아 있으면 쉰다', () => {
  const { state, boss } = facing(500);
  const called = () => state.enemies.filter(({ memory }) => memory.caller === boss.id);
  waitFor(state, () => called().length > 0);
  assert.deepEqual(
    called()
      .map(({ type }) => type)
      .sort(),
    ['cursive', 'cursive', 'paren', 'paren'],
  );
  for (let tick = 0; tick < ticks(60); tick += 1) {
    for (const enemy of called()) enemy.hp = Infinity;
    hold(state, STILL, 1);
  }
  assert.equal(called().length, REDPEN.summonLimit);
});

test('절반 아래에서는 원이 두 겹이고 간격이 30% 줄지만 예고는 그대로다', () => {
  const { state, boss } = facing(300);
  boss.hp = boss.maxHp * 0.4;
  waitFor(state, () => boss.phase === 'windup');
  const [circle] = circles(state);
  assert.equal(circle.shape.type === 'circle' && circle.shape.radius, REDPEN.circleOuter);
  assert.equal(circle.warnTotal, REDPEN.aim + REDPEN.draw);
  assert.ok(Math.abs(boss.memory.circle - REDPEN.circleEvery * 0.7) < 2 * TICK);
});

test('덧칠 4단계는 빨간 펜의 간격도 줄인다', () => {
  const { state, boss } = facing(300, 4);
  waitFor(state, () => boss.phase === 'windup');
  const every = REDPEN.circleEvery * (1 + tierRules(4).bossInterval);
  assert.ok(Math.abs(boss.memory.circle - every) < 2 * TICK);
});

test('빨간 펜을 잡으면 그 위험이 모두 사라진다', () => {
  const { state, boss } = drawing();
  boss.hp = 0;
  hold(state, STILL, 1);
  assert.equal(state.hazards.filter(({ owner }) => owner === 'redpen').length, 0);
});
