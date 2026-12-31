/** 게임 키(이동 밖의 것)를 Game의 동작으로 잇는다: ESC · P · 1 2 3 · R · M, 메뉴의 방향키. */
import type { Direction, Ui } from '../ui/index.ts';
import type { Game } from './game.ts';

/** 메뉴에서 초점을 옮기는 키 */
const DIRECTIONS: Record<string, Direction> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

/** 처리했으면 true */
export function handleKey(game: Game, ui: Ui, code: string): boolean {
  const direction = DIRECTIONS[code];
  if (direction) {
    if (game.screen !== 'play') ui.navigate(direction);
    return true;
  }
  switch (code) {
    case 'Escape':
    case 'KeyP':
      if (game.screen === 'play') game.pause();
      else if (game.screen === 'pause') game.resume();
      else game.back();
      return true;
    case 'Digit1':
    case 'Digit2':
    case 'Digit3':
    case 'Numpad1':
    case 'Numpad2':
    case 'Numpad3':
      game.choose(Number(code.slice(-1)) - 1);
      return true;
    case 'KeyR':
      game.reroll();
      return true;
    case 'KeyM':
      game.toggleSound();
      return true;
    default:
      return false;
  }
}
