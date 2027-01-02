/** 지면 사건 '맞춤법': 낱말 쌍, 카드의 자리, 그은 고리의 판정, 상(UPDATE-11.md 5절). */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { REWARD_BESIDE, SPELLING } from '../src/data/events.ts';
import { LOOP, PLAYER, TICK, VIEW } from '../src/data/rules.ts';
import { SPELLING_PAIRS } from '../src/data/spelling.ts';
import { MANUSCRIPT } from '../src/data/stages/manuscript.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { perimeter } from '../src/sim/index.ts';
import { closeLoop } from '../src/sim/systems/lasso.ts';
import { cardSize } from '../src/sim/systems/spelling.ts';
import type { CharacterId, Challenge, GameState, Point, WordCard } from '../src/sim/types.ts';
import { STILL, emptyRun, hold, only } from './helpers.ts';

type Spelling = Extract<Challenge, { kind: 'spelling' }>;

const seconds = (value: number) => Math.round(value / TICK);

function started(seed = 7, characterId: CharacterId = 'clerk'): GameState {
  const state = emptyRun({ stage: 'manuscript', seed, characterId });
  state.player.invulnerable = Infinity;
  state.player.xpNeed = 1e9;
  state.director.challengesDue = ['spelling'];
  hold(state, STILL, 1);
  return state;
}

function gameOf(state: GameState): Spelling {
  const [game] = state.challenges;
  assert.equal(game?.kind, 'spelling');
  return game as Spelling;
}

const cardOf = (state: GameState, wrong: boolean): WordCard =>
  gameOf(state).cards.find((card) => card.wrong === wrong)!;

/** 카드를 grow만큼 넉넉히 두른 네모 고리 */
function around(card: WordCard, grow = 12): Point[] {
  const { width, height } = cardSize(card);
  const [x, y] = [width / 2 + grow, height / 2 + grow];
  return [
    { x: card.x - x, y: card.y - y },
    { x: card.x + x, y: card.y - y },
    { x: card.x + x, y: card.y + y },
    { x: card.x - x, y: card.y + y },
  ];
}

/** 화면 전체를 두른 고리: 두 장이 다 든다. */
function everything({ player }: GameState): Point[] {
  return around({ x: player.x, y: player.y, word: '가', wrong: false }, 600);
}

const chests = (state: GameState) => state.pickups.filter((pickup) => pickup.kind === 'chest');

const phases = (state: GameState) =>
  only(state.events, 'challenge').map((event) => [event.phase, event.count]);

test('낱말 쌍은 서로 다르고, 한 낱말이 두 쌍에 나오지 않는다', () => {
  const words = SPELLING_PAIRS.flatMap(({ wrong, right }) => [wrong, right]);
  assert.equal(new Set(words).size, words.length);
  assert.ok(SPELLING_PAIRS.length >= SPELLING.rounds);
});

test('원고지는 3:10 · 7:00 · 12:00에 맞춤법을 시작한다', () => {
  const due = MANUSCRIPT.events.filter((event) => event.type === 'spelling');
  assert.deepEqual(
    due.map((event) => event.at),
    [190, 420, 720],
  );
  const state = emptyRun({ stage: 'manuscript' });
  state.time = 190 - TICK;
  state.director.nextEvent = MANUSCRIPT.events.indexOf(due[0]);
  const [first] = only(hold(state, STILL, 2), 'challenge');
  assert.deepEqual([first.phase, first.kind], ['start', 'spelling']);
});

test('한 판의 세 문제는 겹치지 않고, 카드 두 장은 화면 안에 틀린 것과 맞는 것이 하나씩이다', () => {
  const sides = new Set<boolean>();
  for (let seed = 1; seed <= 60; seed += 1) {
    const state = started(seed);
    const { picks, cards } = gameOf(state);
    assert.equal(new Set(picks).size, SPELLING.rounds);
    const pair = SPELLING_PAIRS[picks[0]];
    assert.deepEqual(
      [cardOf(state, true).word, cardOf(state, false).word],
      [pair.wrong, pair.right],
    );
    for (const card of cards) {
      const { width, height } = cardSize(card);
      assert.ok(Math.abs(card.x - state.player.x) + width / 2 < VIEW.width / 2);
      assert.ok(Math.abs(card.y - state.player.y) + height / 2 < VIEW.height / 2);
    }
    sides.add(cardOf(state, true).x < state.player.x);
  }
  assert.equal(sides.size, 2, '틀린 카드가 놓이는 쪽은 정해져 있지 않다');
});

test('도구 없이 기본 선으로 가장 긴 카드를 감싸고, 두 장은 함께 감쌀 수 없다', () => {
  const longest = Math.max(
    ...SPELLING_PAIRS.flatMap(({ wrong, right }) =>
      [wrong, right].map((word) => cardSize({ word }).width),
    ),
  );
  // 몸이 글자를 덮지 않게 반지름만큼 띄운 네모를 닫힌 길로 돈다.
  const grow = PLAYER.radius + 3;
  const round = 2 * (longest + SPELLING.cell + grow * 4);
  assert.ok(round < LOOP.length - 40, `넉넉해야 한다: ${round}`);
  // 두 카드를 함께 두르려면 가운데 사이를 두 번 오가야 한다.
  for (let seed = 1; seed <= 60; seed += 1) {
    const [a, b] = gameOf(started(seed)).cards;
    assert.ok(2 * Math.hypot(a.x - b.x, a.y - b.y) > LOOP.length, `${seed}`);
  }
  assert.ok(perimeter(around(cardOf(started(), true), grow)) < LOOP.length);
});

test('틀린 쪽만 감싸면 맞힘이고, 두 번째에 도장 상자를 옆에 놓고, 세 번째로 끝난다', () => {
  const state = started();
  state.events = [];
  closeLoop(state, around(cardOf(state, true)));
  assert.deepEqual(phases(state), [['score', 1]]);
  assert.equal(chests(state).length, 0);
  assert.equal(gameOf(state).round, 1);
  assert.equal(cardOf(state, true).word, SPELLING_PAIRS[gameOf(state).picks[1]].wrong);
  state.events = [];
  closeLoop(state, around(cardOf(state, true)));
  assert.deepEqual(phases(state), [
    ['score', 2],
    ['solved', 2],
  ]);
  const [chest] = chests(state);
  assert.deepEqual([chest.x - state.player.x, chest.y - state.player.y], [REWARD_BESIDE, 0]);
  closeLoop(state, around(cardOf(state, true)));
  assert.equal(state.challenges.length, 0);
  assert.equal(chests(state).length, 1);
});

test('맞는 쪽이나 둘 다를 감싸면 틀림이고 옳은 표기를 알린다. 벌은 없고 하나는 틀려도 된다', () => {
  for (const loopOf of [(state: GameState) => around(cardOf(state, false)), everything]) {
    const state = started();
    const { right } = SPELLING_PAIRS[gameOf(state).picks[0]];
    const { hp } = state.player;
    state.events = [];
    closeLoop(state, loopOf(state));
    const [event] = only(state.events, 'challenge');
    assert.deepEqual([event.phase, event.word, event.count], ['miss', right, 0]);
    assert.deepEqual([gameOf(state).round, state.player.hp], [1, hp]);
    closeLoop(state, around(cardOf(state, true)));
    closeLoop(state, around(cardOf(state, true)));
    assert.equal(chests(state).length, 1);
  }
});

test('빈 고리나 네 귀퉁이가 다 들지 않은 고리는 문제를 넘기지 않는다', () => {
  const state = started();
  closeLoop(state, around(cardOf(state, true), -3));
  closeLoop(state, around({ ...state.player, word: '가', wrong: false }, 30));
  assert.deepEqual([gameOf(state).round, gameOf(state).right], [0, 0]);
});

test('제도사의 넓힌 자리는 카드를 감싸지 않는다. 그은 고리만 본다', () => {
  const state = started(7, 'drafter');
  const card = cardOf(state, true);
  closeLoop(state, around(card, -3));
  assert.equal(gameOf(state).round, 0);
});

test('카드를 감싼 고리에 든 느낌표에는 불이 붙는다', () => {
  const state = started();
  const card = cardOf(state, true);
  const bang = spawnEnemy(state, 'bang', card.x, card.y);
  closeLoop(state, around(card, 40));
  assert.equal(gameOf(state).right, 1);
  assert.ok(bang.memory.fuse !== undefined);
});

test('두 문제를 못 맞히고 시간이 다 되면 상 없이 끝난다', () => {
  const state = started();
  closeLoop(state, around(cardOf(state, true)));
  const events = hold(state, STILL, seconds(SPELLING.time) + 2);
  assert.equal(only(events, 'challenge').at(-1)?.phase, 'end');
  assert.deepEqual([state.challenges.length, chests(state).length], [0, 0]);
});

test('사건 중에 저장한 판을 이으면 문제와 카드가 그대로다', () => {
  const state = started();
  closeLoop(state, around(cardOf(state, false)));
  Object.assign(state.director, { debt: 0, nextEvent: 0 });
  state.player.invulnerable = 0;
  const saved = decodeRun(encodeRun('a', 'b', state));
  assert.deepEqual(saved?.state?.challenges, state.challenges);
});
