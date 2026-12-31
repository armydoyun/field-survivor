/** 2지면의 바탕: 다섯 줄 오선과 마디선. 한 장에 긋는 선만 안다. 이어 붙이기는 paper.ts */
import { COLOR } from './palette.ts';
import { GRAIN_TILE } from './paper-grain.ts';
import type { Pen } from './sketch.ts';

/** 오선 사이의 간격. 종이 한 장(GRAIN_TILE)이 이것의 배수라 이어 붙여도 맞는다. */
const STAFF_EVERY = 200;
const STAFF_TOP = 50;
const LINES = 5;
const LINE_GAP = 16;
/** 마디선은 종이 한 장에 하나 */
const BAR_X = 160;

export function paintStaff(pen: Pen): void {
  pen.strokeStyle = COLOR.gridBold;
  pen.lineWidth = 1.2;
  pen.beginPath();
  for (let top = STAFF_TOP; top < GRAIN_TILE; top += STAFF_EVERY) {
    for (let line = 0; line < LINES; line += 1) {
      pen.moveTo(0, top + line * LINE_GAP);
      pen.lineTo(GRAIN_TILE, top + line * LINE_GAP);
    }
    pen.moveTo(BAR_X, top);
    pen.lineTo(BAR_X, top + (LINES - 1) * LINE_GAP);
  }
  pen.stroke();
}
