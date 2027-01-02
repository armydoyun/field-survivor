/** 원고지의 적 그림: 괄호의 속(괄호는 manuscript-marks.ts) · 느낌표. 모두 똑바로 선다. */
import type { FoeId } from '../sim/types.ts';
import type { FoeLook, FoePainter } from './enemy-art.ts';
import { COLOR } from './palette.ts';
import { disc, jitter, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';

function eyes(pen: Pen, y: number, spread: number, size: number, ink: string): void {
  pen.fillStyle = ink;
  for (const side of [-1, 1]) {
    disc(pen, side * spread, y, size);
    pen.fill();
  }
}

/** 괄호의 속: 네모나게 눌러 쓴 작은 글씨 뭉치 */
const paren: FoePainter = (pen, radius, frame, ink) => {
  pen.fillStyle = COLOR.paperBright;
  pen.strokeStyle = ink;
  pen.lineWidth = 1.8;
  wobblyCircle(pen, radius * 0.66, 0.1, frame * 23 + 3);
  pen.fill();
  pen.stroke();
  eyes(pen, -radius * 0.08, radius * 0.22, radius * 0.11, ink);
  pen.lineWidth = 1.4;
  pen.beginPath();
  pen.moveTo(-radius * 0.2, radius * 0.28);
  pen.quadraticCurveTo(0, radius * (0.2 + jitter(frame) * 0.04), radius * 0.2, radius * 0.28);
  pen.stroke();
};

/** 느낌표: 위가 넓고 끝이 둥근 획과 아래의 둥근 점. 눈은 획에 있다. */
const bang: FoePainter = (pen, radius, frame, ink) => {
  const sway = jitter(frame * 5) * 0.05 * radius;
  pen.fillStyle = COLOR.inkWash;
  pen.strokeStyle = ink;
  pen.lineWidth = 2.2;
  pen.beginPath();
  pen.moveTo(-radius * 0.2 + sway, radius * 0.25);
  pen.quadraticCurveTo(-radius * 0.72, -radius * 0.85, -radius * 0.5, -radius * 1.15);
  pen.quadraticCurveTo(sway, -radius * 1.55, radius * 0.5, -radius * 1.15);
  pen.quadraticCurveTo(radius * 0.72, -radius * 0.85, radius * 0.2 + sway, radius * 0.25);
  pen.quadraticCurveTo(sway, radius * 0.48, -radius * 0.2 + sway, radius * 0.25);
  pen.fill();
  pen.stroke();
  eyes(pen, -radius * 0.75, radius * 0.2, radius * 0.12, ink);
  pen.fillStyle = ink;
  disc(pen, sway * 0.5, radius * 0.88, radius * 0.32);
  pen.fill();
};

export const MANUSCRIPT_LOOKS: Partial<Record<FoeId, FoeLook>> = {
  paren: { paint: paren, upright: true },
  bang: { paint: bang, upright: true, sheet: 3.6 },
};
