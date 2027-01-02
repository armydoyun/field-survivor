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

/** 느낌표: 위는 먹으로 꽉 칠한 쐐기 획, 아래 점 자리는 눈 있는 작은 흰 얼굴 */
const bang: FoePainter = (pen, radius, frame, ink) => {
  const sway = jitter(frame * 5) * 0.06 * radius;
  pen.fillStyle = ink;
  pen.strokeStyle = ink;
  pen.lineWidth = 1.8;
  pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(-radius * 0.38 + sway, -radius * 1.5);
  pen.quadraticCurveTo(sway, -radius * 1.72, radius * 0.4 + sway, -radius * 1.52);
  pen.lineTo(radius * 0.12, -radius * 0.22);
  pen.quadraticCurveTo(0, -radius * 0.12, -radius * 0.13, -radius * 0.22);
  pen.closePath();
  pen.fill();
  pen.stroke();
  pen.save();
  pen.translate(0, radius * 0.55);
  pen.fillStyle = COLOR.paperBright;
  wobblyCircle(pen, radius * 0.6, 0.08, frame * 29 + 11);
  pen.fill();
  pen.stroke();
  eyes(pen, 0, radius * 0.22, radius * 0.11, ink);
  pen.restore();
};

export const MANUSCRIPT_LOOKS: Partial<Record<FoeId, FoeLook>> = {
  paren: { paint: paren, upright: true },
  bang: { paint: bang, upright: true, sheet: 3.6 },
};
