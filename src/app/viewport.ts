/** 1280×720 화면을 창 크기에 맞춘다. */
import { VIEW } from '../data/rules.ts';
import type { Point } from '../sim/types.ts';

/** 창의 좌표(px)를 1280×720 화면의 좌표로 */
export type ToView = (x: number, y: number) => Point;

/** 16:9 논리 화면을 창에 맞춰 통째로 줄이고 늘린다. 남는 자리는 가운데로 나눈다. 돌려주는 것은 그 반대 변환이다. */
export function fitStage(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  resize: (scale: number) => void,
): ToView {
  let [scale, left, top] = [1, 0, 0];
  function fit(): void {
    scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    left = (window.innerWidth - VIEW.width * scale) / 2;
    top = (window.innerHeight - VIEW.height * scale) / 2;
    resize(scale * window.devicePixelRatio);
    canvas.style.width = `${VIEW.width * scale}px`;
    canvas.style.height = `${VIEW.height * scale}px`;
    canvas.style.transform = `translate(${left}px, ${top}px)`;
    stage.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
  }
  window.addEventListener('resize', fit);
  fit();
  return (x, y) => ({ x: (x - left) / scale, y: (y - top) / scale });
}
