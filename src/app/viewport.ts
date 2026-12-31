/** 1280×720 화면을 창 크기에 맞춘다. */
import { VIEW } from '../data/rules.ts';
import type { Point } from '../sim/types.ts';

/** 창의 좌표(px)를 1280×720 화면의 좌표로 */
export type ToView = (x: number, y: number) => Point;

/** 플레이어에서 화면의 그곳까지. 카메라가 플레이어를 따라가므로 화면 가운데가 플레이어다. 흔들림은 무시한다. */
export function fromPlayer(at: Point): Point {
  return { x: at.x - VIEW.width / 2, y: at.y - VIEW.height / 2 };
}

/** 플레이어에서 그만큼 떨어진 세계의 자리 */
export function spotAt(offset: Point, player: Point): Point {
  return { x: player.x + offset.x, y: player.y + offset.y };
}

/** 16:9 논리 화면을 창에 맞춰 통째로 줄이고 늘린다. 남는 자리는 가운데로 나눈다. 돌려주는 것은 그 반대 변환이다. */
export function fitStage(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  resize: (scale: number) => void,
  pixels: (scale: number, density: number) => number = (scale, density) => scale * density,
): ToView {
  let [scale, left, top] = [1, 0, 0];
  let [width, height] = [0, 0];
  function fit(): void {
    [width, height] = [window.innerWidth, window.innerHeight];
    scale = Math.min(width / VIEW.width, height / VIEW.height);
    left = (width - VIEW.width * scale) / 2;
    top = (height - VIEW.height * scale) / 2;
    resize(pixels(scale, window.devicePixelRatio));
    canvas.style.width = `${VIEW.width * scale}px`;
    canvas.style.height = `${VIEW.height * scale}px`;
    canvas.style.transform = `translate(${left}px, ${top}px)`;
    stage.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
  }
  /** 창은 그대로인데 두 손가락으로 확대한 것이면 다시 맞추지 않는다. */
  function refit(): void {
    if (window.innerWidth !== width || window.innerHeight !== height) fit();
  }
  window.addEventListener('resize', fit);
  // 휴대폰의 주소창이 접히고 펴질 때 window의 resize가 늦거나 오지 않는 브라우저가 있다.
  window.visualViewport?.addEventListener('resize', refit);
  fit();
  return (x, y) => ({ x: (x - left) / scale, y: (y - top) / scale });
}
