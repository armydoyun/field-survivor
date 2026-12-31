/** 바탕 종이: 모눈과 티끌. */
import { VIEW } from '../data/rules.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';

const GRID = 40;
const BOLD_EVERY = 5;
/** 종이 결을 흩뿌리는 칸 */
const SPECK_CELL = 64;

function gridLines(scene: Scene, bold: boolean): void {
  const { pen, camera } = scene;
  const left = camera.x - VIEW.width / 2 - GRID;
  const top = camera.y - VIEW.height / 2 - GRID;
  const right = left + VIEW.width + GRID * 2;
  const bottom = top + VIEW.height + GRID * 2;
  pen.strokeStyle = bold ? COLOR.gridBold : COLOR.grid;
  pen.lineWidth = 1;
  pen.beginPath();
  for (let column = Math.ceil(left / GRID); column * GRID < right; column += 1) {
    if ((column % BOLD_EVERY === 0) !== bold) continue;
    pen.moveTo(column * GRID, top);
    pen.lineTo(column * GRID, bottom);
  }
  for (let row = Math.ceil(top / GRID); row * GRID < bottom; row += 1) {
    if ((row % BOLD_EVERY === 0) !== bold) continue;
    pen.moveTo(left, row * GRID);
    pen.lineTo(right, row * GRID);
  }
  pen.stroke();
}

/** 종이의 티끌. 같은 자리에는 언제나 같은 티끌이 있다. */
function specks(scene: Scene): void {
  const { pen, camera } = scene;
  const firstColumn = Math.floor((camera.x - VIEW.width / 2) / SPECK_CELL);
  const firstRow = Math.floor((camera.y - VIEW.height / 2) / SPECK_CELL);
  const columns = Math.ceil(VIEW.width / SPECK_CELL) + 1;
  const rows = Math.ceil(VIEW.height / SPECK_CELL) + 1;
  pen.fillStyle = COLOR.speck;
  pen.beginPath();
  for (let column = firstColumn; column < firstColumn + columns; column += 1) {
    for (let row = firstRow; row < firstRow + rows; row += 1) {
      const seed = column * 57 + row * 131;
      const x = (column + 0.5 + jitter(seed) * 0.5) * SPECK_CELL;
      const y = (row + 0.5 + jitter(seed + 1) * 0.5) * SPECK_CELL;
      pen.rect(x, y, 2.5 + jitter(seed + 2), 1.5);
    }
  }
  pen.fill();
}

export function drawPaper(scene: Scene): void {
  gridLines(scene, false);
  gridLines(scene, true);
  specks(scene);
}
