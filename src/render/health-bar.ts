/** 내 체력과 정예 체력의 막대: 펜으로 두른 테. 테는 값과 상관없이 그대로이고 길이만 값을 따른다. */
import { COLOR } from './palette.ts';
import { traceStroke, wobbledLine } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

const HEIGHT = 5;
/** 테가 흔들리는 폭(px). 작은 막대라 적게 흔든다. */
const WOBBLE = 0.5;

export interface HealthBar {
  left: number;
  top: number;
  width: number;
  /** 남은 비율(0 ~ 1) */
  ratio: number;
  frame: number;
  color?: string;
}

/** 펜으로 두른 테 한 장. 너비와 장마다 구워 두고 옮겨 찍기만 한다. (0, 0)이 한가운데다. */
function paintFrame(pen: Pen, width: number, frame: number): void {
  const corners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: HEIGHT },
    { x: 0, y: HEIGHT },
  ];
  pen.translate(-width / 2, -HEIGHT / 2);
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  corners.forEach((from, index) => {
    const to = corners[(index + 1) % 4];
    traceStroke(pen, wobbledLine(from, to, frame, WOBBLE), 1.1);
  });
  pen.fill();
}

export function drawHealthBar(
  { pen, sprites }: Scene,
  { left, top, width, ratio, frame, color = COLOR.ink }: HealthBar,
): void {
  pen.fillStyle = COLOR.paperBright;
  pen.fillRect(left, top, width, HEIGHT);
  // 채운 길이는 값 그대로다. 가장자리는 테가 덮는다.
  pen.fillStyle = color;
  pen.fillRect(left, top, width * ratio, HEIGHT);
  pen.save();
  pen.translate(left + width / 2, top + HEIGHT / 2);
  stamp(pen, sprites, {
    key: `bar:${width}:${frame}`,
    size: width + 4,
    paint: (brush) => paintFrame(brush, width, frame),
  });
  pen.restore();
}
