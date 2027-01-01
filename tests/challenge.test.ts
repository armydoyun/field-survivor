/** 지면 고유 사건: 시작하는 때, 빈칸 문제, 박자 맞추기. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { BEAT_GAME, QUIZ, REWARD_BESIDE } from '../src/data/events.ts';
import { BEAT, LOOP, TICK, VIEW } from '../src/data/rules.ts';
import { STAGES } from '../src/data/stages/index.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { loopDamage } from '../src/sim/index.ts';
import { closeLoop } from '../src/sim/systems/lasso.ts';
import type { Challenge, ChallengeKind, GameState, Point } from '../src/sim/types.ts';
import { STILL, emptyRun, hold, only } from './helpers.ts';

const STAGE_OF = { quiz: 'grid', beat: 'staff' } as const;

const seconds = (value: number) => Math.round(value / TICK);

/** 사건이 밀려 있는 빈 판에서 한 틱 */
function started(kind: ChallengeKind, seed = 7): GameState {
  const state = emptyRun({ stage: STAGE_OF[kind], seed });
  state.player.invulnerable = Infinity;
  state.player.xpNeed = 1e9;
  state.director.challengesDue = [kind];
  hold(state, STILL, 1);
  return state;
}

function quizOf(state: GameState): Extract<Challenge, { kind: 'quiz' }> {
  const [quiz] = state.challenges;
  assert.equal(quiz?.kind, 'quiz');
  return quiz as Extract<Challenge, { kind: 'quiz' }>;
}

/** 한 변 2×half인 네모 고리 */
function square({ x, y }: Point, half = 80): Point[] {
  return [
    { x: x - half, y: y - half },
    { x: x + half, y: y - half },
    { x: x + half, y: y + half },
    { x: x - half, y: y + half },
  ];
}

const chests = (state: GameState) => state.pickups.filter((pickup) => pickup.kind === 'chest');

test('모눈은 빈칸 문제, 오선지는 박자 맞추기가 세 번 예정되어 있다', () => {
  for (const [kind, id] of Object.entries(STAGE_OF)) {
    const { events } = STAGES.find((stage) => stage.id === id)!;
    const due = events.filter((event) => event.type === 'quiz' || event.type === 'beat');
    assert.deepEqual(
      due.map((event) => [event.type, event.at]),
      [190, 420, 720].map((at) => [kind, at]),
    );
    const state = emptyRun({ stage: id });
    state.time = 190 - TICK;
    state.director.nextEvent = events.indexOf(due[0]);
    const [first] = only(hold(state, STILL, 2), 'challenge');
    assert.deepEqual([first.phase, first.kind, state.challenges.length], ['start', kind, 1]);
  }
});

test('보스가 살아 있으면 미루고, 마지막 보스가 나온 뒤에는 시작하지 않는다', () => {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  state.player.xpNeed = 1e9;
  const boss = spawnEnemy(state, 'crumple', 400, 0);
  state.director.challengesDue = ['quiz'];
  hold(state, STILL, seconds(1));
  assert.equal(state.challenges.length, 0);
  Object.assign(boss, { hp: 0, killer: 'loop' });
  hold(state, STILL, 3);
  assert.equal(state.challenges.length, 1);

  const late = emptyRun();
  late.time = STAGES[0].events.at(-1)!.at;
  late.director.challengesDue = ['quiz'];
  hold(late, STILL, 3);
  assert.deepEqual([late.challenges.length, late.director.challengesDue.length], [0, 0]);
});

test('사건을 하는 동안 낙서 상자는 놓이지 않고 끝난 뒤에 놓인다', () => {
  const state = started('beat');
  state.director.boxesDue = 1;
  hold(state, STILL, seconds(1));
  assert.equal(state.boxes.length, 0);
  hold(state, STILL, seconds(BEAT_GAME.time));
  assert.equal(state.boxes.length, 1);
});

test('빈칸 셋은 서로 떨어져 화면 안에 놓인다', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const state = started('quiz', seed);
    const { blanks } = quizOf(state);
    assert.equal(blanks.length, QUIZ.blanks);
    for (const [index, blank] of blanks.entries()) {
      const [dx, dy] = [blank.x - state.player.x, blank.y - state.player.y];
      const reach = Math.hypot(dx, dy / QUIZ.squash);
      assert.ok(reach > QUIZ.near - 1 && reach < QUIZ.far + 1, `${reach}`);
      assert.ok(Math.abs(dx) + QUIZ.half < VIEW.width / 2);
      assert.ok(Math.abs(dy) + QUIZ.half < VIEW.height / 2);
      for (const other of blanks.slice(index + 1)) {
        const apart = Math.max(Math.abs(other.x - blank.x), Math.abs(other.y - blank.y));
        assert.ok(apart > QUIZ.half * 2, `${seed}: ${apart}`);
      }
    }
  }
});

test('네 귀퉁이를 감싼 칸이 채워지고, 셋을 채우면 도장 상자가 옆에 놓인다', () => {
  const state = started('quiz');
  const { blanks } = quizOf(state);
  // 귀퉁이 하나가 밖이면 채워지지 않는다.
  closeLoop(state, square(blanks[0], QUIZ.half - 4));
  assert.ok(!blanks[0].done);
  closeLoop(state, square(blanks[0], QUIZ.half + 4));
  assert.ok(blanks[0].done);
  closeLoop(state, square(blanks[1]));
  assert.equal(chests(state).length, 0);
  state.events = [];
  closeLoop(state, square(blanks[2]));
  assert.deepEqual(
    only(state.events, 'challenge').map((event) => [event.phase, event.count]),
    [
      ['score', 3],
      ['solved', 3],
    ],
  );
  assert.equal(state.challenges.length, 0);
  const [chest] = chests(state);
  assert.deepEqual([chest.x - state.player.x, chest.y - state.player.y], [REWARD_BESIDE, 0]);
});

test('한 고리로 여러 칸을 채울 수 있고, 시간이 다 되면 그냥 끝난다', () => {
  const state = started('quiz');
  closeLoop(state, square(state.player, 500));
  assert.equal(state.challenges.length, 0);
  assert.equal(chests(state).length, 1);

  const late = started('quiz');
  const events = hold(late, STILL, seconds(QUIZ.time) + 2);
  assert.equal(only(events, 'challenge').at(-1)?.phase, 'end');
  assert.deepEqual([late.challenges.length, late.pickups.length], [0, 0]);
});

/** 박에서 off초 벗어난 때에, 버티는 적 하나를 가둔 고리를 닫는다. 준 피해와 적 */
function beatLoop(state: GameState, off: number) {
  state.time = 250 * BEAT + off;
  const enemy = spawnEnemy(state, 'dust', state.player.x + 40, state.player.y);
  Object.assign(enemy, { hp: 1e6, maxHp: 1e6 });
  closeLoop(state, square(enemy));
  const dealt = 1e6 - enemy.hp;
  state.enemies = [];
  return dealt;
}

test('박의 앞뒤 창 안에서 닫은 고리만 두 배로 들어가고 센다', () => {
  const state = started('beat');
  for (const [off, rate] of [
    [0, BEAT_GAME.damage],
    [BEAT_GAME.window - TICK, BEAT_GAME.damage],
    [-BEAT_GAME.window + TICK, BEAT_GAME.damage],
    [BEAT_GAME.window + TICK, 1],
    [BEAT / 2, 1],
  ]) {
    const dealt = beatLoop(state, off);
    assert.ok(Math.abs(dealt - loopDamage(state) * rate) < 1e-6, `${off}: ${dealt}`);
  }
  const [game] = state.challenges;
  assert.equal(game.kind === 'beat' && game.hits, 3);
});

test('빈 고리는 세지 않고, 다섯 번에 도장 상자를 한 번 받으며 두 배는 이어진다', () => {
  const state = started('beat');
  state.time = 250 * BEAT;
  closeLoop(state, square(state.player));
  for (let hit = 0; hit < BEAT_GAME.goal - 1; hit += 1) beatLoop(state, 0);
  assert.equal(chests(state).length, 0);
  beatLoop(state, 0);
  assert.equal(chests(state).length, 1);
  const dealt = beatLoop(state, 0);
  assert.ok(Math.abs(dealt - loopDamage(state) * BEAT_GAME.damage) < 1e-6);
  assert.equal(chests(state).length, 1);
});

test('박에 맞춰 지운 적의 경험치는 두 배다', () => {
  const value = (off: number) => {
    const state = started('beat');
    state.time = 250 * BEAT + off;
    const enemy = spawnEnemy(state, 'dust', state.player.x + 40, state.player.y);
    closeLoop(state, square(enemy));
    hold(state, STILL, 1);
    return state.player.xp;
  };
  assert.equal(value(-TICK), value(BEAT / 2) * BEAT_GAME.xp);
  assert.ok(value(BEAT / 2) >= LOOP.xpRate);
});

test('박마다 알리고 시간이 다 되면 끝난다', () => {
  const state = started('beat');
  const events = only(hold(state, STILL, seconds(BEAT_GAME.time) + 2), 'challenge');
  const ticks = events.filter((event) => event.phase === 'tick').length;
  assert.ok(Math.abs(ticks - BEAT_GAME.time / BEAT) <= 1, `${ticks}`);
  assert.equal(events.at(-1)?.phase, 'end');
  assert.equal(state.challenges.length, 0);
});

test('사건 중에 저장한 판을 이으면 칸과 남은 시간까지 그대로다', () => {
  const state = started('quiz');
  closeLoop(state, square(quizOf(state).blanks[1]));
  // 무한대는 JSON에 옮길 수 없다. 빈 판의 표시를 되돌린다.
  Object.assign(state.director, { debt: 0, nextEvent: 0 });
  state.player.invulnerable = 0;
  const saved = decodeRun(encodeRun('a', 'b', state));
  assert.deepEqual(saved?.state?.challenges, state.challenges);
});
