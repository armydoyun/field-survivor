/** 키보드 읽기: 누르고 있는 이동 키와, 처음 눌린 순간 알리기. */
import type { Input } from '../sim/types.ts';

/** 한글 입력 상태에서도 되도록 글자가 아니라 자판의 자리(code)로 읽는다. */
const MOVES: Record<string, { axis: 'x' | 'y'; sign: -1 | 1 }> = {
  KeyA: { axis: 'x', sign: -1 },
  ArrowLeft: { axis: 'x', sign: -1 },
  KeyD: { axis: 'x', sign: 1 },
  ArrowRight: { axis: 'x', sign: 1 },
  KeyW: { axis: 'y', sign: -1 },
  ArrowUp: { axis: 'y', sign: -1 },
  KeyS: { axis: 'y', sign: 1 },
  ArrowDown: { axis: 'y', sign: 1 },
};

const CONFIRM = new Set(['Enter', 'NumpadEnter', 'Space']);

export interface Keyboard {
  read(): Input;
  release(): void;
}

/**
 * 누르고 있는 이동 키를 누른 순서대로 기억한다. 반대 키를 함께 누르면 나중 것이 이긴다.
 * 모든 키는 처음 눌린 순간에만 onKey로 넘긴다(이동 키는 메뉴에서 초점을 옮긴다).
 * onKey가 true면 브라우저 기본 동작을 막는다.
 */
export function createKeyboard(target: Window, onKey: (code: string) => boolean): Keyboard {
  const held: string[] = [];

  function drop(code: string): void {
    const index = held.indexOf(code);
    if (index >= 0) held.splice(index, 1);
  }

  target.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code in MOVES) {
      event.preventDefault();
      if (!held.includes(event.code)) held.push(event.code);
      if (!event.repeat) onKey(event.code);
      return;
    }
    // Enter를 누르고 있어도 다음 화면의 버튼까지 눌리지 않게 한다.
    if (event.repeat) {
      if (CONFIRM.has(event.code)) event.preventDefault();
      return;
    }
    if (onKey(event.code)) event.preventDefault();
  });
  target.addEventListener('keyup', (event) => drop(event.code));

  return {
    read() {
      const input: Input = { x: 0, y: 0 };
      for (const code of held) {
        const { axis, sign } = MOVES[code];
        input[axis] = sign;
      }
      return input;
    },
    release: () => held.splice(0),
  };
}
