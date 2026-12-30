import { createRenderer } from '../render/index.ts';
import { createUi } from '../ui/index.ts';
import { createDisguise } from './disguise.ts';
import { Game } from './game.ts';
import { createKeyboard } from './input.ts';
import { fitStage } from './viewport.ts';

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`화면 요소가 없다: ${id}`);
  return element as T;
}

/** 이동이 아닌 키. 처리했으면 true */
function handleKey(game: Game, code: string): boolean {
  switch (code) {
    case 'Escape':
    case 'KeyP':
      if (game.screen === 'pause') game.resume();
      else game.pause();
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
      // 소리는 2단계에서 만든다. 지금은 설정값과 표시만 바뀐다.
      game.settings.sound = !game.settings.sound;
      return true;
    default:
      return false;
  }
}

function main(): void {
  const canvas = byId<HTMLCanvasElement>('paper');
  const stage = byId('stage');
  const renderer = createRenderer(canvas);
  const ui = createUi(stage, {
    start: () => game.start(),
    choose: (index) => game.choose(index),
    reroll: () => game.reroll(),
    resume: () => game.resume(),
    quit: () => game.quit(),
  });
  const game = new Game({ renderer, show: ui.show, readInput: () => keyboard.read() });
  const disguise = createDisguise(byId('cover'), byId('game'));
  let covered = false;

  const keyboard = createKeyboard(window, (code) => {
    if (code === 'F9') {
      game.pause();
      covered = disguise.toggle();
      // 감췄던 화면이 돌아오면 초점도 되돌린다.
      if (!covered) ui.show(game.screen, game.run);
      return true;
    }
    return covered ? false : handleKey(game, code);
  });

  const leave = () => {
    keyboard.release();
    game.pause();
  };
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });

  fitStage(canvas, stage, renderer.resize);
  ui.show('title', null);

  // 자동 점검 도구가 상태를 읽는 창구. 주소 끝에 #debug를 붙였을 때만 연다.
  if (location.hash === '#debug') Object.assign(window, { marginRun: () => game.run });

  let before = performance.now();
  const frame = (now: number) => {
    const elapsed = Math.max(0, now - before) / 1000;
    before = now;
    if (!covered) game.frame(elapsed);
    const run = game.run;
    if (!covered && run) ui.update(run, game.settings);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main();
