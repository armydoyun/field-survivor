import type { FoeId } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { disc, jitter, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 오른쪽을 보는 모습을 원점에 그린다. frame은 손그림이 떨리는 장면 번호다. */
export type FoePainter = (pen: Pen, radius: number, frame: number, ink: string) => void;

const dust: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  pen.lineWidth = 1.6;
  for (let layer = 0; layer < 3; layer += 1) {
    wobblyCircle(pen, radius * (1 - layer * 0.25), 0.22, frame * 31 + layer * 17);
    if (layer === 0) {
      pen.fillStyle = COLOR.paperBright;
      pen.fill();
    }
    pen.stroke();
  }
  pen.fillStyle = ink;
  for (const side of [-1, 1]) {
    disc(pen, radius * 0.35, side * radius * 0.3, 1.7);
    pen.fill();
  }
};

const bug: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  pen.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    for (let leg = -1; leg <= 1; leg += 1) {
      const sway = jitter(frame * 7 + leg + side) * 2;
      pen.beginPath();
      pen.moveTo(leg * radius * 0.45, side * radius * 0.4);
      pen.lineTo(leg * radius * 0.6 + sway, side * radius * 1.05);
      pen.stroke();
    }
  }
  pen.fillStyle = ink;
  pen.beginPath();
  pen.ellipse(0, 0, radius, radius * 0.52, 0, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = COLOR.paperBright;
  pen.beginPath();
  pen.moveTo(-radius * 0.7, 0);
  pen.lineTo(radius * 0.4, 0);
  pen.stroke();
};

const clip: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  pen.lineWidth = 3;
  const shake = jitter(frame) * 0.6;
  for (const [length, height, shift] of [
    [radius * 2, radius * 1.15, 0],
    [radius * 1.35, radius * 0.6, radius * 0.12],
  ]) {
    pen.beginPath();
    pen.roundRect(-length / 2 + shift, -height / 2 + shake, length, height, height / 2);
    pen.stroke();
  }
};

/** 전용 그림이 없는 적은 이름 없는 낙서 동그라미로 그린다. */
const plain: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  pen.fillStyle = COLOR.paperBright;
  pen.lineWidth = 2.5;
  wobblyCircle(pen, radius, 0.08, frame * 13);
  pen.fill();
  pen.stroke();
};

const PAINTERS: Partial<Record<FoeId, FoePainter>> = { dust, bug, clip };

export function foePainter(id: FoeId): FoePainter {
  return PAINTERS[id] ?? plain;
}
