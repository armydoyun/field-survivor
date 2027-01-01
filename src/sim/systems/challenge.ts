/** 지면 고유 사건의 흐름: 때가 되면 시작하고, 남은 시간을 줄이고, 상을 놓는다(UPDATE-9.md 5 ~ 7절). */
import { REWARD_BESIDE } from '../../data/events.ts';
import { TICK } from '../../data/rules.ts';
import { stageData } from '../../data/stages/index.ts';
import { beatStarts } from '../beat.ts';
import { addPickup } from '../drops.ts';
import type { Challenge, GameState, SimContext } from '../types.ts';
import { newBeatGame } from './beat-game.ts';
import { newQuiz } from './quiz.ts';

type Phase = 'start' | 'tick' | 'score' | 'solved' | 'end';

export function countOf(challenge: Challenge): number {
  if (challenge.kind === 'beat') return challenge.hits;
  return challenge.blanks.filter((blank) => blank.done).length;
}

export function announce(
  state: GameState,
  challenge: Challenge,
  phase: Phase,
  { x, y } = state.player as { x: number; y: number },
): void {
  const { kind } = challenge;
  const blanks =
    phase === 'solved' && challenge.kind === 'quiz'
      ? challenge.blanks.map((blank) => ({ x: blank.x, y: blank.y }))
      : undefined;
  state.events.push({ type: 'challenge', kind, phase, count: countOf(challenge), x, y, blanks });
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
  const challenge = kind === 'quiz' ? newQuiz(ctx) : newBeatGame();
  state.challenges.push(challenge);
  announce(state, challenge, 'start');
}

export function updateChallenges(ctx: SimContext): void {
  const { state } = ctx;
  for (const challenge of state.challenges) {
    challenge.left -= TICK;
    if (challenge.left <= 0) {
      announce(state, challenge, 'end');
    } else if (challenge.kind === 'beat' && beatStarts(state.time)) {
      announce(state, challenge, 'tick');
    }
  }
  state.challenges = state.challenges.filter(({ left }) => left > 0);
  startDue(ctx);
}
