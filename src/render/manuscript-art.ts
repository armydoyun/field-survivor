/** 원고지의 적 그림: 괄호의 속 · 느낌표 · 말줄임표의 점 · 흘림 글씨. 괄호와 눈 등은 manuscript-marks.ts */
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

/** 말줄임표의 점: 눌러 찍은 먹 점. 앞장선 점의 눈은 manuscript-marks.ts */
const ellipsis: FoePainter = (pen, radius, frame, ink) => {
  pen.fillStyle = ink;
  pen.strokeStyle = ink;
  pen.lineWidth = 1.8;
  wobblyCircle(pen, radius * 0.82, 0.1, frame * 19 + 7, 9);
  pen.fill();
  pen.stroke();
};

/** 흘림 글씨: 이어 흘려 쓴 'ℓℓo' 한 획. 오른쪽으로 달린다. */
const cursive: FoePainter = (pen, radius, frame, ink) => {
  const sway = jitter(frame * 7) * 0.1;
  const curve = (...values: [number, number, number, number, number, number]) => {
    const [ax, ay, bx, by, x, y] = values.map((value) => value * radius);
    pen.bezierCurveTo(ax, ay, bx, by, x, y);
  };
  pen.strokeStyle = ink;
  pen.lineWidth = 2.2;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(-radius * 1.7, radius * 0.45);
  curve(-1, 0.3, -0.5, -0.9 + sway, -0.85, -0.9 + sway);
  curve(-1.2, -0.9 + sway, -1, 0.5, -0.45, 0.4);
  curve(0.1, 0.25, 0.45, -0.85 - sway, 0.1, -0.85 - sway);
  curve(-0.25, -0.85 - sway, -0.1, 0.5, 0.5, 0.4);
  curve(0.75, 0.35, 0.75, -0.4, 1.15, -0.4);
  curve(1.65, -0.4, 1.6, 0.45, 1.1, 0.45);
  curve(0.7, 0.45, 0.85, -0.3, 1.75, -0.15);
  pen.stroke();
};

export const MANUSCRIPT_LOOKS: Partial<Record<FoeId, FoeLook>> = {
  paren: { paint: paren, upright: true },
  bang: { paint: bang, upright: true, sheet: 3.6 },
  ellipsis: { paint: ellipsis, upright: true },
  cursive: { paint: cursive, upright: false, sheet: 3.8 },
};
