import { VIEW } from '../data/rules.ts';
import type { Pickup } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, jitter, line, star, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit, stamp } from './sprites.ts';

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

function paintGem(pen: Pen, radius: number): void {
  pen.fillStyle = COLOR.xp;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2;
  pen.rotate(Math.PI / 4);
  pen.beginPath();
  pen.rect(-radius * 0.65, -radius * 0.65, radius * 1.3, radius * 1.3);
  pen.stroke();
  pen.fill();
}

function paintStar(pen: Pen, radius: number): void {
  pen.fillStyle = COLOR.xp;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 3.5;
  star(pen, radius);
  pen.stroke();
  pen.fill();
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1;
  pen.stroke();
}

/** 도장 상자: 뚜껑 달린 나무 상자에 파란 도장 자국 */
function paintChest(pen: Pen): void {
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2;
  pen.fillStyle = COLOR.wood;
  pen.beginPath();
  pen.roundRect(-15, -5, 30, 18, 3);
  pen.fill();
  pen.stroke();
  pen.beginPath();
  pen.roundRect(-17, -13, 34, 9, 3);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2;
  wobblyCircle(pen, 6.5, 0.06, 4);
  pen.stroke();
  pen.fillStyle = COLOR.mine;
  star(pen, 3.6);
  pen.fill();
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 3;
  line(pen, -3, -13, 3, -13);
}

function drawChest(scene: Scene, chest: Pickup): void {
  const { pen, sprites } = scene;
  const pulse = (scene.clock * 1.6) % 1;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2;
  pen.globalAlpha = 0.7 * (1 - pulse);
  disc(pen, 0, 0, 18 + pulse * 22);
  pen.stroke();
  pen.globalAlpha = 1;
  stamp(pen, sprites, `chest:${chest.radius}`, 42, paintChest);
}

export function drawPickups(scene: Scene): void {
  const { pen, sprites, state } = scene;
  for (const pickup of state.pickups) {
    const at = between(pickup, scene.alpha);
    if (!isVisible(scene, at, 40)) continue;
    const bobbing = { x: at.x, y: at.y + Math.sin(scene.clock * 4 + pickup.id) * 1.5 };
    const { kind, radius } = pickup;
    if (kind === 'chest') {
      pen.save();
      pen.translate(bobbing.x, bobbing.y);
      drawChest(scene, pickup);
      pen.restore();
      continue;
    }
    blit(pen, sprites, bobbing, {
      key: `pickup:${kind}:${radius}`,
      size: radius * 2 + 10,
      paint: (brush) => (kind === 'star' ? paintStar : paintGem)(brush, radius),
    });
  }
}
