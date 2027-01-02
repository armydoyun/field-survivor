/** 1지면의 일반 적 그림과 모든 적의 그림 찾기. 오선지의 적은 staff-art.ts, 보스는 boss-art.ts에 있다. */
import type { FoeId } from '../sim/types.ts';
import { bossPainter } from './boss-art.ts';
import { MANUSCRIPT_LOOKS } from './manuscript-art.ts';
import { COLOR } from './palette.ts';
import { disc, jitter, line, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { STAFF_LOOKS } from './staff-art.ts';

/** 오른쪽을 보는 모습을 원점에 그린다. frame은 손그림이 떨리는 장면 번호다. */
export type FoePainter = (pen: Pen, radius: number, frame: number, ink: string) => void;

export interface FoeLook {
  paint: FoePainter;
  /** 바라보는 쪽과 관계없이 똑바로 선다. */
  upright: boolean;
  /** 그림 칸의 크기(반지름의 배수). 없으면 보통 크기 */
  sheet?: number;
  /** 위로 긴 그림의 가운데가 몸에서 올라간 높이(반지름의 배수) */
  rise?: number;
}

function eyes(pen: Pen, x: number, spread: number, size: number, ink: string): void {
  pen.fillStyle = ink;
  for (const side of [-1, 1]) {
    disc(pen, x, side * spread, size);
    pen.fill();
  }
}

/** 먼지: 여러 겹의 헝클어진 동그라미 */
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
  eyes(pen, radius * 0.35, radius * 0.3, 1.7, ink);
};

/** 책벌레: 납작한 몸에 여섯 다리와 더듬이 */
const bug: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  pen.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    for (let leg = -1; leg <= 1; leg += 1) {
      const sway = jitter(frame * 7 + leg + side) * 2;
      line(
        pen,
        leg * radius * 0.45,
        side * radius * 0.4,
        leg * radius * 0.6 + sway,
        side * radius * 1.05,
      );
    }
    line(pen, radius * 0.85, side * radius * 0.2, radius * 1.35, side * radius * 0.55);
  }
  pen.fillStyle = ink;
  pen.beginPath();
  pen.ellipse(0, 0, radius, radius * 0.52, 0, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = COLOR.paperBright;
  line(pen, -radius * 0.7, 0, radius * 0.4, 0);
  eyes(pen, radius * 0.6, radius * 0.18, 1.3, COLOR.paperBright);
};

/** 잉크 방울: 뭉클한 얼룩과 튄 자국, 동그란 눈 */
const blot: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  pen.fillStyle = COLOR.inkWash;
  pen.lineWidth = 2.4;
  wobblyCircle(pen, radius * 0.95, 0.16, frame * 23 + 3, 9);
  pen.fill();
  pen.stroke();
  pen.fillStyle = ink;
  for (let drop = 0; drop < 3; drop += 1) {
    const angle = 2.2 + drop * 1.4 + jitter(frame + drop) * 0.15;
    disc(pen, Math.cos(angle) * radius * 1.14, Math.sin(angle) * radius * 1.14, radius * 0.13);
    pen.fill();
  }
  for (const side of [-1, 1]) {
    pen.fillStyle = COLOR.paperBright;
    disc(pen, radius * 0.25, side * radius * 0.32, radius * 0.22);
    pen.fill();
    pen.fillStyle = ink;
    disc(pen, radius * 0.33, side * radius * 0.32, radius * 0.1);
    pen.fill();
  }
};

/** 클립: 겹쳐 말린 철사 */
const clip: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  const shake = jitter(frame) * 0.6;
  for (const [width, color] of [
    [5.5, COLOR.paperBright],
    [3, ink],
  ] as const) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    for (const [length, height, shift] of [
      [radius * 2, radius * 1.15, 0],
      [radius * 1.35, radius * 0.6, radius * 0.12],
    ]) {
      pen.beginPath();
      pen.roundRect(-length / 2 + shift, -height / 2 + shake, length, height, height / 2);
      pen.stroke();
    }
  }
  eyes(pen, radius * 0.42, radius * 0.17, 1.6, ink);
};

/** 압정병: 납작한 압정 머리에 앞으로 겨눈 바늘. 끝의 빨간 점이 쏘는 것이다. */
const pin: FoePainter = (pen, radius, frame, ink) => {
  pen.strokeStyle = ink;
  pen.lineWidth = 2;
  for (const side of [-1, 1]) {
    const step = jitter(frame * 5 + side) * 2;
    line(pen, -radius * 0.4, side * radius * 0.5, -radius * 0.7 + step, side * radius * 1.05);
  }
  line(pen, 0, 0, radius * 1.15, 0);
  pen.fillStyle = COLOR.paperBright;
  pen.lineWidth = 2.4;
  disc(pen, -radius * 0.15, 0, radius * 0.72);
  pen.fill();
  pen.stroke();
  disc(pen, -radius * 0.15, 0, radius * 0.34);
  pen.stroke();
  pen.fillStyle = COLOR.danger;
  disc(pen, radius * 1.15, 0, 2.6);
  pen.fill();
};

/** 얼룩: 문질러 번진 흑연. 느리고 단단해 보이게 두껍다. */
const smudge: FoePainter = (pen, radius, frame, ink) => {
  pen.fillStyle = COLOR.inkWash;
  pen.strokeStyle = ink;
  pen.lineWidth = 3.5;
  wobblyCircle(pen, radius, 0.13, frame * 3 + 41, 10);
  pen.fill();
  pen.stroke();
  pen.lineWidth = 1.4;
  pen.strokeStyle = COLOR.inkSoft;
  for (let streak = -3; streak <= 3; streak += 1) {
    const y = streak * radius * 0.2;
    const reach = radius * Math.sqrt(1 - (streak * 0.22) ** 2) * 0.8;
    line(pen, -reach, y + jitter(frame + streak) * 2, reach * 0.3, y - radius * 0.14);
  }
  pen.strokeStyle = ink;
  pen.lineWidth = 2.5;
  for (const side of [-1, 1]) {
    line(pen, radius * 0.3, side * radius * 0.42, radius * 0.55, side * radius * 0.2);
  }
  eyes(pen, radius * 0.45, radius * 0.22, radius * 0.08, ink);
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

const LOOKS: Partial<Record<FoeId, FoeLook>> = {
  dust: { paint: dust, upright: false },
  bug: { paint: bug, upright: false },
  blot: { paint: blot, upright: true },
  clip: { paint: clip, upright: false },
  pin: { paint: pin, upright: false },
  smudge: { paint: smudge, upright: true },
  ...STAFF_LOOKS,
  ...MANUSCRIPT_LOOKS,
};

/** held는 감싸기에 걸린 보스 */
export function foeLook(id: FoeId, held = false): FoeLook {
  const boss = bossPainter(id, held);
  if (boss) return { paint: boss, upright: true };
  return LOOKS[id] ?? { paint: plain, upright: false };
}
