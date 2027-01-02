/** 연습장의 안내: 위의 걸음 상자, 왼쪽 아래의 안심 글, 오른쪽 아래의 건너뛰기. */
import type { GameState, PracticeStep } from '../sim/types.ts';
import { button, h, setText } from './dom.ts';
import { withKey } from './key-hints.ts';

const TITLES: Record<PracticeStep, string> = {
  move: '연습 1 / 4  움직이기',
  wrap: '연습 2 / 4  고리 만들기',
  box: '연습 3 / 4  감싸야 열리는 것',
  grow: '연습 4 / 4  자라기',
  done: '연습 끝',
};

const LINES: Record<PracticeStep, string> = {
  move: 'WASD · 방향키를 누르거나 갈 곳을 클릭해 점선 원까지 가세요.',
  wrap: '연필 길을 따라 돌아, 지나온 선에 다시 닿으세요.',
  box: '낙서 상자를 고리로 통째로 감싸면 열립니다.',
  grow: '별을 모두 주워 카드를 한 장 고르세요.',
  done: '잘했습니다. 이제 시작합니다.',
};

const MOVE_TOUCH = '아무 곳에나 손가락을 대고 밀어 점선 원까지 가세요.';

export function skipButton(touch: boolean, onSkip: () => void): HTMLElement {
  const skip = button(withKey('건너뛰기', 'ESC', touch), onSkip);
  skip.classList.add('practice-skip');
  return skip;
}

export function createPracticeCard(touch: boolean, onSkip: () => void) {
  const title = h('b');
  const line = h('p');
  const box = h('div', { class: 'practice-box' }, title, line);
  const calm = h('div', { class: 'practice-calm' }, '연습장에서는 다치지 않습니다.');
  const root = h('div', { class: 'practice' }, box, calm, skipButton(touch, onSkip));
  root.hidden = true;
  return {
    root,
    /** 연습장이면 true */
    update({ practice }: Readonly<GameState>): boolean {
      root.hidden = !practice;
      if (!practice) return false;
      const { step } = practice;
      setText(title, TITLES[step]);
      setText(line, step === 'move' && touch ? MOVE_TOUCH : LINES[step]);
      return true;
    },
  };
}
