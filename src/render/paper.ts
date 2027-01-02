/** 바탕 종이: 결 · 줄 · 티끌. 한 장을 구워 세계에 이어 붙인다. 줄은 paper-*.ts가 긋는다. */
import { VIEW } from '../data/rules.ts';
import type { PaperId } from '../data/schema.ts';
import { stageData } from '../data/stages/index.ts';
import { COLOR } from './palette.ts';
import { GRAIN_TILE, paintGrain } from './paper-grain.ts';
import { paintGrid } from './paper-grid.ts';
import { paintManuscript } from './paper-manuscript.ts';
import { paintStaff } from './paper-staff.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { tileOf } from './sprites.ts';

const SPECKS = 40;

/** 바탕마다 한 장에 긋는 줄 */
const LINES: Record<PaperId, (pen: Pen) => void> = {
  grid: paintGrid,
  staff: paintStaff,
  manuscript: paintManuscript,
};

function specks(pen: Pen): void {
  pen.fillStyle = COLOR.speck;
  for (let index = 0; index < SPECKS; index += 1) {
    const seed = 300 + index * 5.3;
    const [x, y] = [0, 1].map((side) => (0.5 + jitter(seed + side) * 0.48) * GRAIN_TILE);
    pen.fillRect(x, y, 2.5 + jitter(seed + 2), 1.5);
  }
}

function paintSheet(pen: Pen, paper: PaperId): void {
  // 배율 때문에 한 장이 픽셀로 떨어지지 않을 때 끝에 빈 줄이 남지 않게 넉넉히 칠한다.
  pen.fillStyle = COLOR.paper;
  pen.fillRect(-1, -1, GRAIN_TILE + 3, GRAIN_TILE + 3);
  paintGrain(pen);
  LINES[paper](pen);
  specks(pen);
}

/** 불투명한 그림을 픽셀에 맞춰 옮기기만 하므로, 화면을 한 색으로 칠하고 모눈을 긋는 것보다 비싸지 않다. */
export function drawPaper({ pen, sprites, state }: Scene): void {
  const { paper } = stageData(state.config.stage);
  const tile = tileOf(sprites, `paper|${paper}`, GRAIN_TILE, (brush) => paintSheet(brush, paper));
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
