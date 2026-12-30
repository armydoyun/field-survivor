import { createAudio } from '../audio/index.ts';
import { createRenderer } from '../render/index.ts';
import { createUi } from '../ui/index.ts';
import { createDisguise } from './disguise.ts';
import { Game } from './game.ts';
import { createKeyboard } from './input.ts';
import type { AudioPort } from './ports.ts';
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
      game.toggleSound();
      return true;
    default:
      return false;
  }
}

/** 브라우저는 사람이 무언가 누르기 전에는 소리를 막는다. 처음 한 번만 푼다. */
function unlockOnce(audio: AudioPort): void {
  const controller = new AbortController();
  const unlock = () => {
    controller.abort();
    audio.unlock();
  };
  for (const type of ['keydown', 'pointerdown'] as const) {
    window.addEventListener(type, unlock, { signal: controller.signal, capture: true });
  }
}

function main(): void {
  const canvas = byId<HTMLCanvasElement>('paper');
  const stage = byId('stage');
  const renderer = createRenderer(canvas);
  const audio: AudioPort = createAudio();
  const ui = createUi(stage, {
    start: () => game.start(),
    choose: (index) => game.choose(index),
    reroll: () => game.reroll(),
    resume: () => game.resume(),
    quit: () => game.quit(),
  });
  const game = new Game({ renderer, audio, show: ui.show, readInput: () => keyboard.read() });
  const disguise = createDisguise(byId('cover'), byId('game'));

  const keyboard = createKeyboard(window, (code) => {
    if (code === 'F9') {
      game.setCovered(disguise.toggle());
      return true;
    }
    return game.covered ? false : handleKey(game, code);
  });

  const leave = () => {
    keyboard.release();
    game.pause();
  };
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });

  unlockOnce(audio);
  fitStage(canvas, stage, renderer.resize);
  ui.show('title', null);

  // 자동 점검 도구가 상태를 읽는 창구. 주소 끝에 #debug를 붙였을 때만 연다.
  if (location.hash === '#debug') Object.assign(window, { marginRun: () => game.run });

  let before = performance.now();
  const frame = (now: number) => {
    const elapsed = Math.max(0, now - before) / 1000;
    before = now;
    game.frame(elapsed);
    if (game.run && !game.covered) ui.update(game.run, game.settings, game.waiting);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main();
