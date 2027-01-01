/** 박자 맞추기: 박에 맞춰 닫은 고리를 가리고 센다(UPDATE-9.md 6절). */
import { BEAT_GAME } from '../../data/events.ts';
import { BEAT } from '../../data/rules.ts';
import type { Challenge, GameState } from '../types.ts';
import { announce, reward } from './challenge.ts';

export type BeatGame = Extract<Challenge, { kind: 'beat' }>;

export function newBeatGame(): BeatGame {
  return { kind: 'beat', left: BEAT_GAME.time, hits: 0 };
}

/** 가장 가까운 박까지의 시간(초) */
export function offBeat(time: number): number {
  return Math.abs(time - Math.round(time / BEAT) * BEAT);
}

/** 지금 닫는 고리가 박에 맞으면 그 사건. 아니면 undefined */
export function onBeat({ challenges, time }: GameState): BeatGame | undefined {
  if (offBeat(time) > BEAT_GAME.window) return undefined;
  return challenges.find((item): item is BeatGame => item.kind === 'beat');
}

/** 적이 든 고리를 박에 맞춰 닫았다. goal번째에 상을 놓는다. */
export function scoreBeat(state: GameState, game: BeatGame): void {
  game.hits += 1;
  announce(state, game, 'score');
  if (game.hits === BEAT_GAME.goal) reward(state, game);
}
