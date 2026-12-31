/** 1지면의 바탕: 모눈. 한 장에 긋는 선만 안다. 이어 붙이기는 paper.ts */
import { COLOR } from './palette.ts';
import { GRAIN_TILE } from './paper-grain.ts';
import type { Pen } from './sketch.ts';

/** 종이 한 장(GRAIN_TILE)은 굵은 모눈 간격(200px)의 배수라 이어 붙여도 모눈이 맞는다. */
const GRID = 40;
const BOLD_EVERY = 5;

function gridLines(pen: Pen, bold: boolean): void {
  pen.strokeStyle = bold ? COLOR.gridBold : COLOR.grid;
  pen.lineWidth = 1;
  pen.beginPath();
  // 끝의 선은 반씩 나뉘어 옆 장과 이어진다.
  for (let index = 0; index * GRID <= GRAIN_TILE; index += 1) {
    if ((index % BOLD_EVERY === 0) !== bold) continue;
    pen.moveTo(index * GRID, 0);
    pen.lineTo(index * GRID, GRAIN_TILE);
    pen.moveTo(0, index * GRID);
    pen.lineTo(GRAIN_TILE, index * GRID);
  }
  pen.stroke();
}

export function paintGrid(pen: Pen): void {
  gridLines(pen, false);
  gridLines(pen, true);
}
