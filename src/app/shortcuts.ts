/** 게임 키(이동 밖의 것)를 Game의 동작으로 잇는다: ESC · P · 1 2 3 · R · M, 메뉴의 방향키와 Tab · Enter. */
import type { Direction, Ui } from '../ui/index.ts';
import type { VoicedGame } from './voiced-actions.ts';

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
export function handleKey(game: VoicedGame, ui: Ui, code: string): boolean {
  const direction = DIRECTIONS[code];
  if (direction) {
    if (game.screen !== 'play' && ui.navigate(direction)) game.moved();
    return true;
  }
  switch (code) {
    // 초점은 브라우저가 옮긴다.
    case 'Tab':
      if (game.screen !== 'play') game.moved();
      return false;
    // 캐릭터 선택에서는 어느 줄에 있든 시작한다. 나머지 버튼의 Enter는 브라우저가 누른다.
    case 'Enter':
    case 'NumpadEnter':
      return game.screen === 'select' && ui.confirm();
    case 'Escape':
    case 'KeyP':
      if (game.practicing) game.leavePractice();
      else if (game.screen === 'play') game.pause();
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
