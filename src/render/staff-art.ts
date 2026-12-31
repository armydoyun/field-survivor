/** 오선지의 적 그림: 음표 · 쌍음표 · 쉼표 · 스타카토. 모두 바라보는 쪽과 관계없이 똑바로 선다. */
import { STEM } from '../data/enemies.ts';
import type { FoeId } from '../sim/types.ts';
import type { FoeLook, FoePainter } from './enemy-art.ts';
import { COLOR } from './palette.ts';
import { disc, jitter, wobblyCircle } from './sketch.ts';

/** 음표: 기운 먹칠 머리에 흰 눈, 위로 뻗은 기둥. 쌍음표의 두 머리도 이것이고 보는 staff-marks.ts가 잇는다. */
const note: FoePainter = (pen, radius, frame, ink) => {
  pen.fillStyle = ink;
  pen.beginPath();
  pen.ellipse(0, 0, radius * 1.15, radius * 0.88, -0.3 + jitter(frame) * 0.04, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = ink;
  pen.lineWidth = 2.4;
  const [x, top] = [STEM.x * radius, STEM.y * radius];
  pen.beginPath();
  pen.moveTo(x, -radius * 0.2);
  pen.quadraticCurveTo(x - radius * 0.14 + jitter(frame + 5) * 0.8, top * 0.55, x, top);
  pen.stroke();
  pen.fillStyle = COLOR.paperBright;
  for (const eye of [0.05, 0.62]) {
    disc(pen, eye * radius, -radius * 0.1, radius * 0.19);
    pen.fill();
  }
};

/** 쉼표: 8분쉼표. 동그란 점에서 갈고리가 나와 아래로 긋는다. */
const rest: FoePainter = (pen, radius, frame, ink) => {
  const sway = jitter(frame * 3) * 0.03;
  const at = (x: number, y: number) => [(x + sway) * radius, y * radius] as const;
  pen.fillStyle = ink;
  disc(pen, -0.55 * radius, -0.55 * radius, 0.34 * radius);
  pen.fill();
  pen.strokeStyle = ink;
  pen.lineWidth = 2.6;
  pen.beginPath();
  pen.moveTo(...at(-0.5, -0.3));
  pen.quadraticCurveTo(...at(0.1, 0.05), ...at(0.75, -0.75));
  pen.quadraticCurveTo(...at(0.2, 0.3), ...at(-0.05, 1.1));
  pen.stroke();
};

/** 스타카토: 옅게 칠한 동그란 몸, 머리 위에 짧은 호 */
const staccato: FoePainter = (pen, radius, frame, ink) => {
  pen.fillStyle = COLOR.inkWash;
  pen.strokeStyle = ink;
  pen.lineWidth = 1.8;
  wobblyCircle(pen, radius, 0.07, frame * 19 + 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = ink;
  for (const side of [-1, 1]) {
    disc(pen, side * radius * 0.32, -radius * 0.1, radius * 0.15);
    pen.fill();
  }
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(0, -radius * 0.55, radius * 1.05, -2.25, -0.9);
  pen.stroke();
};

/** 기둥까지 담는 칸과, 그 칸의 가운데가 머리에서 올라간 높이(반지름의 배수) */
const STEMMED = { sheet: 4.6, rise: 1.05 } as const;

export const STAFF_LOOKS: Partial<Record<FoeId, FoeLook>> = {
  note: { paint: note, upright: true, ...STEMMED },
  pair: { paint: note, upright: true, ...STEMMED },
  rest: { paint: rest, upright: true },
  staccato: { paint: staccato, upright: true, sheet: 3.6 },
};
