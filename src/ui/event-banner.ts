/** 지면 고유 사건의 제목 띠: 무엇을 하는가, 남은 시간, 몇 개 했는가. */
import { BEAT_GAME, QUIZ, SPELLING } from '../data/events.ts';
import type { Challenge, GameState } from '../sim/types.ts';
import { clock, h, setText } from './dom.ts';

/** 화면 위에서 띠가 놓이는 높이와, 보스 체력 띠 하나마다 내려가는 만큼(px) */
const TOP = 56;
const BOSS_ROW = 40;

const TITLES: Record<Challenge['kind'], string> = {
  quiz: '빈칸 문제: 모두 감싸라',
  beat: '박자에 맞춰 올가미를 닫아라',
  spelling: '맞춤법: 틀린 글자만 감싸라',
};

function progress(challenge: Challenge): string {
  if (challenge.kind === 'beat') {
    return `♪ ${Math.min(challenge.hits, BEAT_GAME.goal)} / ${BEAT_GAME.goal}`;
  }
  if (challenge.kind === 'spelling') {
    return `${challenge.round + 1} / ${SPELLING.rounds} 문제 · 맞힘 ${challenge.right}`;
  }
  return `${challenge.blanks.filter((blank) => blank.done).length} / ${QUIZ.blanks}`;
}

export function createEventBanner() {
  const title = h('b');
  const left = h('span', { class: 'event-left' });
  const count = h('div', { class: 'event-count' });
  const root = h(
    'div',
    { class: 'event-banner' },
    h('div', { class: 'event-title' }, title, left),
    count,
  );
  root.hidden = true;
  return {
    root,
    /** 띠가 떠 있으면 true */
    update(state: Readonly<GameState>): boolean {
      const [challenge] = state.challenges;
      root.hidden = !challenge;
      if (!challenge) return false;
      setText(title, TITLES[challenge.kind]);
      setText(left, clock(Math.ceil(challenge.left)).slice(1));
      setText(count, progress(challenge));
      const bosses = state.enemies.filter((enemy) => enemy.rank === 'boss').length;
      root.style.top = `${TOP + bosses * BOSS_ROW}px`;
      root.dataset.kind = challenge.kind;
      return true;
    },
  };
}
