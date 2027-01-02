/** 지면 고유 사건의 흐름: 때가 되면 시작하고, 남은 시간을 줄이고, 상을 놓는다(UPDATE-9.md 5 ~ 7절). */
import { REWARD_BESIDE } from '../../data/events.ts';
import type { WaveEventData } from '../../data/schema.ts';
import { TICK } from '../../data/rules.ts';
import { stageData } from '../../data/stages/index.ts';
import { beatStarts } from '../beat.ts';
import { addPickup } from '../drops.ts';
import type { Challenge, ChallengeKind, GameState, Point, SimContext } from '../types.ts';
import { newBeatGame } from './beat-game.ts';
import { newQuiz } from './quiz.ts';
import { newSpelling } from './spelling.ts';

type Phase = 'start' | 'tick' | 'score' | 'miss' | 'solved' | 'end';

interface Kind<C extends Challenge> {
  create(ctx: SimContext): C;
  /** 채운 칸 · 맞춘 수 · 맞힌 문제 */
  count(challenge: C): number;
  /** 박마다 알리는가 */
  beats?: boolean;
  /** 상을 받을 때 함께 알리는 자리 */
  marks?(challenge: C): Point[];
}

/** 사건의 갈래마다 다른 것. 새 사건은 types/director.ts에 모양을, 여기에 한 항목을 더한다. */
const KINDS: { [K in ChallengeKind]: Kind<Extract<Challenge, { kind: K }>> } = {
  quiz: {
    create: newQuiz,
    count: ({ blanks }) => blanks.filter((blank) => blank.done).length,
    marks: ({ blanks }) => blanks.map(({ x, y }) => ({ x, y })),
  },
  beat: { create: newBeatGame, count: ({ hits }) => hits, beats: true },
  spelling: { create: newSpelling, count: ({ right }) => right },
};

const kindOf = (challenge: Challenge) => KINDS[challenge.kind] as Kind<Challenge>;

/** 웨이브 표의 사건 가운데 지면 고유 사건인가 */
export function isChallenge(
  event: WaveEventData,
): event is Extract<WaveEventData, { type: ChallengeKind }> {
  return Object.hasOwn(KINDS, event.type);
}

export function countOf(challenge: Challenge): number {
  return kindOf(challenge).count(challenge);
}

export function announce(
  state: GameState,
  challenge: Challenge,
  phase: Phase,
  { x, y } = state.player as { x: number; y: number },
  word?: string,
): void {
  const { kind } = challenge;
  const blanks = phase === 'solved' ? kindOf(challenge).marks?.(challenge) : undefined;
  const count = countOf(challenge);
  state.events.push({ type: 'challenge', kind, phase, count, x, y, blanks, word });
}

/** 상: 도장 상자를 내 옆에 놓는다. 걸어가서 줍는다. */
export function reward(state: GameState, challenge: Challenge): void {
  addPickup(state, 'chest', state.player.x + REWARD_BESIDE, state.player.y, 0);
  announce(state, challenge, 'solved');
}

/** 이 지면의 마지막 보스가 나올 때가 지났는가. 그 뒤에는 아무것도 시작하지 않는다. */
function finalBossCame({ config, time }: GameState): boolean {
  const { events, finalBoss } = stageData(config.stage);
  return events.some(
    (event) => event.type === 'boss' && event.boss === finalBoss && event.at <= time,
  );
}

function startDue(ctx: SimContext): void {
  const { state } = ctx;
  const { director } = state;
  if (director.challengesDue.length === 0 || state.challenges.length > 0) return;
  if (state.enemies.some(({ rank }) => rank === 'boss')) return;
  if (finalBossCame(state)) {
    director.challengesDue = [];
    return;
  }
  const kind = director.challengesDue.shift();
  const challenge = KINDS[kind!].create(ctx);
  state.challenges.push(challenge);
  announce(state, challenge, 'start');
}

export function updateChallenges(ctx: SimContext): void {
  const { state } = ctx;
  for (const challenge of state.challenges) {
    challenge.left -= TICK;
    if (challenge.left <= 0) {
      announce(state, challenge, 'end');
    } else if (kindOf(challenge).beats && beatStarts(state.time)) {
      announce(state, challenge, 'tick');
    }
  }
  state.challenges = state.challenges.filter(({ left }) => left > 0);
  startDue(ctx);
}
