/** 바탕 종이: 결 · 모눈 · 티끌. 한 장을 구워 세계에 이어 붙인다. */
import { VIEW } from '../data/rules.ts';
import { COLOR } from './palette.ts';
import { GRAIN_TILE, paintGrain } from './paper-grain.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { tileOf } from './sprites.ts';

/** 종이 한 장(GRAIN_TILE)은 굵은 모눈 간격(200px)의 배수라 이어 붙여도 모눈이 맞는다. */
const GRID = 40;
const BOLD_EVERY = 5;
const SPECKS = 40;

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

function specks(pen: Pen): void {
  pen.fillStyle = COLOR.speck;
  for (let index = 0; index < SPECKS; index += 1) {
    const seed = 300 + index * 5.3;
    const [x, y] = [0, 1].map((side) => (0.5 + jitter(seed + side) * 0.48) * GRAIN_TILE);
    pen.fillRect(x, y, 2.5 + jitter(seed + 2), 1.5);
  }
}

function paintSheet(pen: Pen): void {
  // 배율 때문에 한 장이 픽셀로 떨어지지 않을 때 끝에 빈 줄이 남지 않게 넉넉히 칠한다.
  pen.fillStyle = COLOR.paper;
  pen.fillRect(-1, -1, GRAIN_TILE + 3, GRAIN_TILE + 3);
  paintGrain(pen);
  gridLines(pen, false);
  gridLines(pen, true);
  specks(pen);
}

/** 불투명한 그림을 픽셀에 맞춰 옮기기만 하므로, 화면을 한 색으로 칠하고 모눈을 긋는 것보다 비싸지 않다. */
export function drawPaper({ pen, sprites }: Scene): void {
  const tile = tileOf(sprites, 'paper', GRAIN_TILE, paintSheet);
  if (!tile) return;
  const { scale, originX, originY } = sprites;
  pen.save();
  pen.setTransform(1, 0, 0, 1, 0, 0);
  const [left, top] = [Math.floor(-originX / GRAIN_TILE), Math.floor(-originY / GRAIN_TILE)];
  for (let column = left; column * GRAIN_TILE + originX < VIEW.width; column += 1) {
    for (let row = top; row * GRAIN_TILE + originY < VIEW.height; row += 1) {
      pen.drawImage(
        tile,
        Math.floor((column * GRAIN_TILE + originX) * scale),
        Math.floor((row * GRAIN_TILE + originY) * scale),
      );
    }
  }
  pen.restore();
}
