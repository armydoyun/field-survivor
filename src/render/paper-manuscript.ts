/** 3지면의 바탕: 원고지. 칸이 이어진 줄과 줄 사이의 좁은 틈. 이어 붙이기는 paper.ts */
import { COLOR } from './palette.ts';
import { GRAIN_TILE } from './paper-grain.ts';
import type { Pen } from './sketch.ts';

/** 칸의 한 변과 줄 사이의 틈. 둘의 합(50)과 칸(40)이 종이 한 장을 나눠 이어 붙여도 맞는다. */
const CELL = 40;
const GAP = 10;

export function paintManuscript(pen: Pen): void {
  pen.strokeStyle = COLOR.manuscript;
  pen.lineWidth = 1.2;
  pen.beginPath();
  for (let top = GAP / 2; top < GRAIN_TILE; top += CELL + GAP) {
    for (const y of [top, top + CELL]) {
      pen.moveTo(0, y);
      pen.lineTo(GRAIN_TILE, y);
    }
    for (let x = CELL / 2; x < GRAIN_TILE; x += CELL) {
      pen.moveTo(x, top);
      pen.lineTo(x, top + CELL);
    }
  }
  pen.stroke();
}
