/** 맞춤법: 낱말 카드 두 장을 놓고, 고리가 감싼 쪽으로 맞힘을 가린다(UPDATE-11.md 5절). */
import { SPELLING } from '../../data/events.ts';
import { SPELLING_PAIRS } from '../../data/spelling.ts';
import { isInside } from '../geometry.ts';
import { nextRandom } from '../rng.ts';
import type { Challenge, GameState, Point, SimContext, WordCard } from '../types.ts';
import { announce, reward } from './challenge.ts';

export type Spelling = Extract<Challenge, { kind: 'spelling' }>;

/** 틀린 카드가 왼쪽에 놓일 확률 */
const EVEN = 0.5;

/** 카드의 크기. 글자(띄어쓰기도)마다 원고지 칸 하나다. */
export function cardSize({ word }: { word: string }): { width: number; height: number } {
  return { width: [...word].length * SPELLING.cell, height: SPELLING.cell };
}

/** 틀린 것과 맞는 것을 내 점의 왼쪽 · 오른쪽에 놓는다. 어느 쪽인지는 뽑는다. */
function deal(state: GameState, pick: number, random: () => number): WordCard[] {
  const { wrong, right } = SPELLING_PAIRS[pick];
  const side = random() < EVEN ? -1 : 1;
  return [wrong, right].map((word, index): WordCard => {
    const reach = SPELLING.near + random() * (SPELLING.far - SPELLING.near);
    return {
      x: state.player.x + (index === 0 ? side : -side) * reach,
      y: state.player.y + (random() * 2 - 1) * SPELLING.sway,
      word,
      wrong: index === 0,
    };
  });
}

/** 겹치지 않는 쌍을 문제 수만큼 뽑고 첫 카드를 놓는다. */
export function newSpelling({ state, random }: SimContext): Spelling {
  const pool = SPELLING_PAIRS.map((_, index) => index);
  const picks = Array.from(
    { length: SPELLING.rounds },
    () => pool.splice(Math.floor(random() * pool.length), 1)[0],
  );
  const cards = deal(state, picks[0], random);
  return { kind: 'spelling', left: SPELLING.time, picks, round: 0, right: 0, cards };
}

/** 네 귀퉁이가 모두 고리 안인가 */
function enclosed(card: WordCard, loop: readonly Point[]): boolean {
  const { width, height } = cardSize(card);
  return [-1, 1].every((dx) =>
    [-1, 1].every((dy) =>
      isInside({ x: card.x + (dx * width) / 2, y: card.y + (dy * height) / 2 }, loop),
    ),
  );
}

/**
 * 고리가 카드를 감쌌으면 그 문제를 가리고 다음 카드를 놓는다. 틀린 쪽만 감싸야 맞힘이다.
 * goal문제째 맞히면 상을 놓는다.
 */
export function answerSpelling(state: GameState, loop: readonly Point[]): void {
  for (const game of state.challenges) {
    if (game.kind !== 'spelling') continue;
    const inside = game.cards.filter((card) => enclosed(card, loop));
    if (inside.length === 0) continue;
    if (inside.every((card) => card.wrong)) {
      game.right += 1;
      announce(state, game, 'score', inside[0]);
      if (game.right === SPELLING.goal) reward(state, game);
    } else {
      const { right } = SPELLING_PAIRS[game.picks[game.round]];
      announce(state, game, 'miss', inside[0], right);
    }
    game.round += 1;
    if (game.round < SPELLING.rounds) {
      game.cards = deal(state, game.picks[game.round], () => nextRandom(state));
    } else {
      state.challenges = state.challenges.filter((item) => item !== game);
    }
  }
}
