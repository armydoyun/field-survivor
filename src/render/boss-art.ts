/** 1지면 보스 셋의 그림과 보스 그림 찾기. 메트로놈은 metronome-art.ts, 빨간 펜은 redpen-art.ts에 있다. */
import type { FoeId } from '../sim/types.ts';
import type { FoePainter } from './enemy-art.ts';
import { metronome } from './metronome-art.ts';
import { COLOR } from './palette.ts';
import { cappedRedpen, redpen } from './redpen-art.ts';
import { disc, jitter, line, spikes, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 화난 눈: 흰자 위에 비스듬한 눈썹 */
function glare(pen: Pen, radius: number, ink: string): void {
  for (const side of [-1, 1]) {
    const x = side * radius * 0.28;
    pen.fillStyle = COLOR.paperBright;
    disc(pen, x, -radius * 0.08, radius * 0.17);
    pen.fill();
    pen.fillStyle = ink;
    disc(pen, x, -radius * 0.05, radius * 0.08);
    pen.fill();
    pen.strokeStyle = ink;
    pen.lineWidth = radius * 0.08;
    line(pen, x + side * radius * 0.2, -radius * 0.38, x - side * radius * 0.16, -radius * 0.2);
  }
}

/** 구겨진 뭉치: 뾰족하게 접힌 종이 공에 구김선 */
const crumple: FoePainter = (pen, radius, frame, ink) => {
  pen.fillStyle = COLOR.paperBright;
  pen.strokeStyle = ink;
  pen.lineWidth = 3.5;
  spikes(pen, radius * 1.05, 0.86, 9, frame * 17 + 5, 0.07);
  pen.fill();
  pen.stroke();
  pen.lineWidth = 1.6;
  pen.strokeStyle = COLOR.inkSoft;
  for (let fold = 0; fold < 7; fold += 1) {
    const angle = fold * 0.9 + jitter(fold) * 0.4;
    const bend = angle + jitter(fold + 3) * 0.8;
    pen.beginPath();
    pen.moveTo(Math.cos(angle) * radius * 0.9, Math.sin(angle) * radius * 0.9);
    pen.lineTo(Math.cos(bend) * radius * 0.45, Math.sin(bend) * radius * 0.45);
    pen.lineTo(jitter(fold + 9) * radius * 0.3, jitter(fold + 11) * radius * 0.3);
    pen.stroke();
  }
  glare(pen, radius, ink);
  pen.strokeStyle = ink;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(-radius * 0.25, radius * 0.42);
  for (let tooth = 1; tooth <= 4; tooth += 1) {
    pen.lineTo(radius * (-0.25 + tooth * 0.125), radius * (tooth % 2 ? 0.3 : 0.42));
  }
  pen.stroke();
};

/** 쏟아진 잉크: 넓게 번진 진한 웅덩이 덩어리 */
const spill: FoePainter = (pen, radius, frame, ink) => {
  const body = ink === COLOR.ink ? '#34465e' : ink;
  pen.fillStyle = body;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 3;
  wobblyCircle(pen, radius, 0.16, frame * 7 + 77, 14);
  pen.fill();
  pen.stroke();
  for (let drop = 0; drop < 6; drop += 1) {
    const angle = drop * 1.05 + 0.3 + jitter(frame + drop) * 0.1;
    const reach = radius * (1.17 + jitter(drop + 21) * 0.08);
    pen.fillStyle = body;
    disc(pen, Math.cos(angle) * reach, Math.sin(angle) * reach, radius * 0.09);
    pen.fill();
  }
  pen.fillStyle = '#7d8da3';
  pen.beginPath();
  pen.ellipse(-radius * 0.4, -radius * 0.5, radius * 0.22, radius * 0.1, -0.6, 0, Math.PI * 2);
  pen.fill();
  glare(pen, radius, COLOR.ink);
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(0, radius * 0.55, radius * 0.24, Math.PI * 1.15, Math.PI * 1.85);
  pen.stroke();
};

/** 파쇄기의 몸통, 투입구와 이빨 */
function shredderBody(pen: Pen, radius: number, ink: string): void {
  const wide = radius * 1.9;
  pen.fillStyle = COLOR.steel;
  pen.strokeStyle = ink;
  pen.lineWidth = 4;
  pen.beginPath();
  pen.roundRect(-wide / 2, -radius * 0.95, wide, radius * 1.45, 10);
  pen.fill();
  pen.stroke();
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  pen.roundRect(-wide * 0.4, -radius * 0.8, wide * 0.8, radius * 0.3, 4);
  pen.fill();
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2.5;
  pen.beginPath();
  for (let tooth = 0; tooth <= 14; tooth += 1) {
    const x = -wide * 0.37 + (wide * 0.74 * tooth) / 14;
    pen.lineTo(x, -radius * (tooth % 2 ? 0.55 : 0.75));
  }
  pen.stroke();
}

/** 파쇄기: 서랍장만 한 기계. 눈은 빨간 불, 아래로 잘린 종이가 늘어진다. */
const shredder: FoePainter = (pen, radius, frame, ink) => {
  for (let strip = -4; strip <= 4; strip += 1) {
    const x = strip * radius * 0.19;
    const length = radius * (0.45 + jitter(strip + 2) * 0.12);
    const sway = jitter(frame * 9 + strip) * 3;
    pen.strokeStyle = ink;
    pen.lineWidth = 7;
    line(pen, x, radius * 0.45, x + sway, radius * 0.5 + length);
    pen.strokeStyle = COLOR.paperBright;
    pen.lineWidth = 4;
    line(pen, x, radius * 0.45, x + sway, radius * 0.5 + length);
  }
  shredderBody(pen, radius, ink);
  for (const side of [-1, 1]) {
    pen.fillStyle = COLOR.danger;
    pen.beginPath();
    pen.moveTo(side * radius * 0.6, -radius * 0.2);
    pen.lineTo(side * radius * 0.18, -radius * 0.02);
    pen.lineTo(side * radius * 0.55, radius * 0.08);
    pen.closePath();
    pen.fill();
  }
  pen.strokeStyle = ink;
  pen.lineWidth = 3;
  line(pen, -radius * 0.45, radius * 0.3, radius * 0.45, radius * 0.3);
};

const BOSS_PAINTERS: Partial<Record<FoeId, FoePainter>> = {
  crumple,
  spill,
  shredder,
  metronome,
  redpen,
};

/** 감싸기에 걸려 있는 동안 모습이 달라지는 보스 */
const HELD_PAINTERS: Partial<Record<FoeId, FoePainter>> = { redpen: cappedRedpen };

export function bossPainter(id: FoeId, held = false): FoePainter | undefined {
  return (held ? HELD_PAINTERS[id] : undefined) ?? BOSS_PAINTERS[id];
}
