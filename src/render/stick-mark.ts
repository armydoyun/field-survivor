/** 손가락 조이스틱의 모양. 16:9 바깥의 빈 띠에도 나와야 해서 전장이 아니라 창 위에 겹친 요소에 그린다. */
import type { InkId } from '../data/schema.ts';
import type { Point } from '../sim/types.ts';
import { inkOf } from './ink.ts';
import { bendOf, roughenCanvas } from './pen-sprite.ts';
import { TURN, wobblyCircle } from './sketch.ts';

/** 손잡이의 반지름(실제 화면 px) */
const KNOB = 19;
/** 원 둘레의 여유. 떨린 선이 잘리지 않는다. */
const MARGIN = 6;
/** 1px을 몇 픽셀로 그릴까 */
const DENSITY = 2;

/** 창의 좌표(px) */
export interface StickPose {
  center: Readonly<Point>;
  finger: Readonly<Point>;
}

/** 라인 보일의 장 수 */
const FRAMES = 3;

/** 가운데가 (0, 0)인 펜 두 겹 원 한 장 */
function paintCircle(canvas: HTMLCanvasElement, radius: number, color: string, frame: number) {
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return;
  pen.setTransform(DENSITY, 0, 0, DENSITY, canvas.width / 2, canvas.height / 2);
  pen.strokeStyle = color;
  for (const [seed, width] of [
    [31, 1.8],
    [47, 1],
  ]) {
    pen.lineWidth = width;
    pen.save();
    pen.rotate((seed / 60) * TURN);
    wobblyCircle(pen, radius, 0.04, seed + frame * 20);
    pen.stroke();
    pen.restore();
  }
  roughenCanvas(pen, { scale: DENSITY, bend: bendOf(radius) });
}

/** 석 장을 옆으로 붙인 캔버스에 그린다. */
function drawCircle(canvas: HTMLCanvasElement, radius: number, color: string): void {
  const size = (radius + MARGIN) * 2;
  canvas.width = size * DENSITY * FRAMES;
  canvas.height = size * DENSITY;
  Object.assign(canvas.style, { width: `${size}px`, height: `${size}px`, objectFit: 'cover' });
  Object.assign(canvas.style, { left: `${-size / 2}px`, top: `${-size / 2}px` });
  const sheet = canvas.getContext('2d');
  const one = document.createElement('canvas');
  one.width = canvas.height;
  one.height = canvas.height;
  if (!sheet) return;
  for (let frame = 0; frame < FRAMES; frame += 1) {
    one.width = canvas.height;
    paintCircle(one, radius, color, frame);
    sheet.drawImage(one, frame * canvas.height, 0);
  }
}

/** root는 창의 왼쪽 위에 놓인 빈 요소다. 돌려주는 함수를 프레임마다 부른다. */
export function createStickMark(
  root: HTMLElement,
  radius: number,
): (pose: StickPose | null, ink: InkId, frame?: number) => void {
  const [ring, knob] = [document.createElement('canvas'), document.createElement('canvas')];
  root.append(ring, knob);
  let drawn: InkId | null = null;
  const place = (canvas: HTMLCanvasElement, { x, y }: Readonly<Point>) => {
    canvas.style.transform = `translate(${x}px, ${y}px)`;
  };
  let shown = -1;
  return (pose, ink, frame = 0) => {
    root.hidden = pose === null;
    if (!pose) return;
    if (drawn !== ink) {
      drawn = ink;
      drawCircle(ring, radius, inkOf(ink).main);
      drawCircle(knob, KNOB, inkOf(ink).main);
    }
    if (shown !== frame) {
      shown = frame;
      for (const canvas of [ring, knob]) canvas.style.objectPosition = `${frame * 50}% 0`;
    }
    place(ring, pose.center);
    place(knob, pose.finger);
  };
}
