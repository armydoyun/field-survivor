/** 형광펜 한 획: 납작한 촉의 비스듬한 양 끝, 진해진 가장자리, 종이가 비치는 마른 줄. */
import { COLOR } from './palette.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 양 끝이 기운 정도(너비의 배수). 기운 끝의 한가운데가 획의 끝이다. */
const LEAN = 0.26;
/** 마른 줄의 수 */
const DRY = 5;

export interface Highlight {
  /** 다 그었을 때의 길이 */
  length: number;
  width: number;
  /** 지금까지 그은 비율(0 ~ 1) */
  drawn: number;
  alpha: number;
  seed: number;
}

/** (0, 0)에서 오른쪽으로 긋는다. 너비의 가운데가 y = 0이다. */
export function drawHighlight(pen: Pen, { length, width, drawn, alpha, seed }: Highlight): void {
  const half = width / 2;
  const reach = length * drawn;
  const slant = half * LEAN;
  const bow = jitter(seed) * Math.min(1.5, width * 0.04);
  pen.save();
  const base = pen.globalAlpha;
  pen.globalAlpha = base * alpha;
  pen.fillStyle = COLOR.highlight;
  pen.beginPath();
  pen.moveTo(slant, -half);
  pen.quadraticCurveTo(reach / 2, -half + bow, reach + slant, -half);
  pen.lineTo(reach - slant, half);
  pen.quadraticCurveTo(reach / 2, half + bow, -slant, half);
  pen.closePath();
  // 마른 줄은 덧칠하지 않고 뚫어 둔다. 밑의 종이와 모눈이 그대로 비친다.
  for (let index = 0; index < DRY; index += 1) {
    const roll = seed + index * 5.1;
    const y = half * 0.78 * (((index + 0.5) / DRY) * 2 - 1 + jitter(roll) * 0.15);
    const from = length * (0.08 + 0.32 * (jitter(roll + 1) + 1));
    const to = Math.min(reach - half * 0.4, from + length * (0.16 + 0.1 * jitter(roll + 2)));
    if (to <= from) continue;
    const thick = Math.min(1.3, width * 0.035);
    pen.moveTo(from, y);
    pen.lineTo((from + to) / 2, y + thick);
    pen.lineTo(to, y);
    pen.lineTo((from + to) / 2, y - thick * 0.3);
    pen.closePath();
  }
  pen.fill('evenodd');
  // 촉의 가장자리에 잉크가 몰린다.
  const edge = Math.min(3, width * 0.09);
  pen.globalAlpha = base * Math.min(1, alpha * 1.7);
  pen.strokeStyle = COLOR.highlight;
  pen.lineCap = 'butt';
  pen.lineWidth = edge;
  pen.beginPath();
  for (const side of [-1, 1]) {
    const y = side * (half - edge / 2);
    pen.moveTo(-side * slant, y);
    pen.quadraticCurveTo(reach / 2, y + bow, reach - side * slant, y);
  }
  pen.stroke();
  pen.restore();
}
