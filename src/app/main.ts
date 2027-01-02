/** 시작점. 화면 · 소리 · 입력 · 저장을 만들어 Game에 잇고 프레임을 돌린다. */
import { createAudio } from '../audio/index.ts';
import { createFoeArt } from '../render/book-art.ts';
import { createMarkArt } from '../render/book-marks.ts';
import { createChrome } from '../render/chrome/index.ts';
import { drawDoodle } from '../render/doodle.ts';
import { createIcons } from '../render/icons/index.ts';
import { createPortraits } from '../render/portrait.ts';
import { createRenderer } from '../render/index.ts';
import { createStickMark } from '../render/stick-mark.ts';
import { createTitleDemo } from '../render/title-demo.ts';
import { createUi } from '../ui/index.ts';
import type { Art, Ui } from '../ui/index.ts';
import { readDebug } from './debug.ts';
import { blockContextMenu } from './context-menu.ts';
import { createDisguise } from './disguise.ts';
import { Game } from './game.ts';
import { STICK } from './joystick.ts';
import { createKeyboard } from './keyboard.ts';
import { watchPortrait } from './orientation.ts';
import { createPointer } from './pointer.ts';
import type { AudioPort } from './ports.ts';
import { handleKey } from './shortcuts.ts';
import { clickSecondTaps } from './second-tap.ts';
import { createSteering } from './steering.ts';
import { browserStorage, openStore } from './storage.ts';
import { MAX_FRAME } from './ticker.ts';
import { guardGestures, isTouchDevice, touchPixels } from './touch-device.ts';
import { unlockOnce } from './unlock-audio.ts';
import { voiced } from './voiced-actions.ts';
import { ignoreStrayPresses } from './stray-press.ts';
import { fitStage } from './viewport.ts';

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`화면 요소가 없다: ${id}`);
  return element as T;
}

/** 창이 초점을 잃거나 가려지거나 닫힐 때 */
function onLeave(leave: () => void): void {
  window.addEventListener('blur', leave);
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });
}

function prepareTouch(): void {
  guardGestures(document.documentElement);
  clickSecondTaps(window, () => performance.now());
}

/** 어느 기기에서나 우클릭 메뉴를 막는다. 손가락 기기인지 돌려준다. */
function preparePage(): boolean {
  blockContextMenu(window);
  const touch = isTouchDevice();
  if (touch) prepareTouch();
  return touch;
}

type TitleDemo = ReturnType<typeof createTitleDemo>;

/** 화면이 쓰는 render의 그림들과, 배율이 바뀌면 다시 구워야 하는 것들 */
function createArt() {
  const icons = createIcons();
  const portraits = createPortraits();
  const chrome = createChrome();
  const titleDemo = createTitleDemo();
  const foes = createFoeArt();
  const marks = createMarkArt();
  const { draw: pen, grain } = chrome;
  const pictures = { icon: icons.make, portrait: portraits.make, foe: foes.make, mark: marks.make };
  const art: Art = { ...pictures, title: titleDemo.open, pen, grain, doodle: drawDoodle };
  return { art, titleDemo, baked: [icons, portraits, chrome, titleDemo, foes, marks] };
}

/** 화면이 갱신될 때마다 판과 정보, 제목의 그림을 진행한다. */
function runFrames(game: Game, ui: Ui, titleDemo: TitleDemo, drawStick: () => void): void {
  let before = performance.now();
  const frame = (now: number) => {
    const elapsed = Math.max(0, now - before) / 1000;
    before = now;
    game.frame(elapsed);
    drawStick();
    const { run, notes } = game;
    if (run && !game.covered) ui.update(run, game.settings, game.waiting, notes.hints(run));
    if (game.titleShown && !document.hidden) titleDemo.advance(Math.min(elapsed, MAX_FRAME));
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function main(): void {
  const debug = readDebug(location.hash);
  const touch = preparePage();
  const canvas = byId<HTMLCanvasElement>('paper');
  const stage = byId('stage');
  const renderer = createRenderer(canvas);
  const { art, titleDemo, baked } = createArt();
  const audio: AudioPort = createAudio();
  const resize = (scale: number) => {
    for (const item of [renderer, ...baked]) item.resize(scale);
  };
  const toView = fitStage(canvas, stage, resize, touch ? touchPixels : undefined);
  const pointer = createPointer(window, {
    toView,
    playing: () => (game.screen === 'play' && !game.covered ? game.run : null),
    now: () => performance.now(),
  });
  // 화면의 버튼은 Game이 만들어진 뒤에야 눌리므로 늦게 묶는다.
  const ui: Ui = createUi(stage, () => actions, art, touch);
  const arrived = ignoreStrayPresses(window, () => performance.now());
  const game: Game = new Game({
    renderer,
    audio,
    show(name, data) {
      ui.show(name, data);
      arrived(name);
    },
    notify: ui.notify,
    readInput: () => steering.read(),
    pointer,
    store: openStore(browserStorage()),
    touch,
    stage: debug.stage,
  });
  // 사람의 조작만 이리로 온다. 창을 벗어나 저절로 멈추는 것은 game을 바로 불러 조용하다.
  const actions = voiced(game, audio);
  const disguise = createDisguise(byId('cover'), byId('game'));

  const keyboard = createKeyboard(window, (code) => {
    if (code === 'F9') {
      game.setCovered(disguise.toggle());
      return true;
    }
    // 숨긴 동안에는 뒤에 있는 버튼이 눌리지 않게 모두 삼킨다.
    return game.covered ? true : handleKey(actions, ui, code);
  });
  const steering = createSteering(keyboard, pointer);

  const leave = () => {
    steering.release();
    game.pause();
  };
  onLeave(leave);

  unlockOnce(audio);
  game.openTitle();
  if (touch) watchPortrait(byId('rotate'), leave);

  // 자동 점검 도구가 상태를 읽는 창구. 주소 끝에 #debug를 붙였을 때만 연다.
  if (debug.open) Object.assign(window, { marginRun: () => game.run });

  const stickMark = createStickMark(byId('stick'), STICK.radius);
  // 조이스틱은 stage 밖에 있어 화면의 박자(data-boil)를 읽어 맞춘다.
  const beat = () => (game.settings.reducedEffects ? 0 : Number(stage.dataset.boil ?? 0));
  runFrames(game, ui, titleDemo, () => stickMark(pointer.stick, game.settings.ink, beat()));
}

main();
