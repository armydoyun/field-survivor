/** 빈칸 문제: 칸을 놓고, 고리가 네 귀퉁이를 감싼 칸을 채운다(UPDATE-9.md 5절). */
import { QUIZ } from '../../data/events.ts';
import { isInside } from '../geometry.ts';
import type { Blank, Challenge, GameState, Point, SimContext } from '../types.ts';
import { announce, reward } from './challenge.ts';

export type Quiz = Extract<Challenge, { kind: 'quiz' }>;

/** 서로 다른 방향이 되게 둘레를 나눠 가진 뒤 조금씩 흔든다(라디안). */
const SWAY = { from: -0.25, span: 0.5 } as const;

/** 내 점 둘레의 타원 위에 칸들을 놓는다. */
export function newQuiz({ state, random }: SimContext): Quiz {
  const turn = random() * Math.PI * 2;
  const blanks = Array.from({ length: QUIZ.blanks }, (_, index): Blank => {
    const angle = turn + (index * Math.PI * 2) / QUIZ.blanks + SWAY.from + random() * SWAY.span;
    const reach = QUIZ.near + random() * (QUIZ.far - QUIZ.near);
    return {
      x: state.player.x + Math.cos(angle) * reach,
      y: state.player.y + Math.sin(angle) * reach * QUIZ.squash,
      done: false,
    };
  });
  return { kind: 'quiz', left: QUIZ.time, blanks };
}

/** 네 귀퉁이가 모두 고리 안인가 */
function enclosed({ x, y }: Blank, loop: readonly Point[]): boolean {
  const { half } = QUIZ;
  return [-half, half].every((dx) =>
    [-half, half].every((dy) => isInside({ x: x + dx, y: y + dy }, loop)),
  );
}

/** 고리가 감싼 칸을 채운다. 다 채우면 상을 놓고 끝난다. */
export function fillBlanks(state: GameState, loop: readonly Point[]): void {
  for (const quiz of state.challenges) {
    if (quiz.kind !== 'quiz') continue;
    for (const blank of quiz.blanks) {
      if (blank.done || !enclosed(blank, loop)) continue;
      blank.done = true;
      announce(state, quiz, 'score', blank);
    }
    if (!quiz.blanks.every((blank) => blank.done)) continue;
    reward(state, quiz);
    state.challenges = state.challenges.filter((item) => item !== quiz);
  }
}
