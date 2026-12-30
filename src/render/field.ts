import { VIEW } from '../data/rules.ts';
import type { Shape } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, star } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

const GRID = 40;
const BOLD_EVERY = 5;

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

export function drawPaper(scene: Scene): void {
  gridLines(scene, false);
  gridLines(scene, true);
}

export function drawPickups(scene: Scene): void {
  const { pen, sprites, state } = scene;
  for (const pickup of state.pickups) {
    const at = between(pickup, scene.alpha);
    if (!isVisible(scene, at, pickup.radius)) continue;
    const bob = Math.sin(scene.clock * 4 + pickup.id) * 1.5;
    pen.save();
    pen.translate(at.x, at.y + bob);
    const { kind, radius } = pickup;
    stamp(pen, sprites, `pickup:${kind}`, radius * 2 + 8, (brush) => {
      brush.fillStyle = COLOR.xp;
      brush.strokeStyle = COLOR.paperBright;
      brush.lineWidth = 2;
      if (kind === 'xp') {
        brush.rotate(Math.PI / 4);
        brush.beginPath();
        brush.rect(-radius * 0.65, -radius * 0.65, radius * 1.3, radius * 1.3);
      } else star(brush, radius);
      brush.stroke();
      brush.fill();
    });
    pen.restore();
  }
}

export function drawShots(scene: Scene): void {
  const { pen, state } = scene;
  for (const shot of state.shots) {
    const at = between(shot, scene.alpha);
    if (!isVisible(scene, at, 20)) continue;
    const speed = Math.hypot(shot.vx, shot.vy) || 1;
    const [dx, dy] = [shot.vx / speed, shot.vy / speed];
    for (const [length, width, color] of [
      [18, shot.radius + 2, COLOR.mineSoft],
      [9, shot.radius, COLOR.ink],
    ] as const) {
      pen.strokeStyle = color;
      pen.lineWidth = width;
      pen.beginPath();
      pen.moveTo(at.x - dx * length, at.y - dy * length);
      pen.lineTo(at.x + dx * 4, at.y + dy * 4);
      pen.stroke();
    }
  }
}

/** 원 또는 띠의 윤곽. scale로 안쪽에 진행률만큼의 모양을 그린다. */
function shapePath(pen: Pen, at: { x: number; y: number }, shape: Shape, scale = 1): void {
  if (shape.type === 'circle') {
    disc(pen, at.x, at.y, shape.radius * scale);
    return;
  }
  bandPath(pen, at, shape.angle, shape.length * scale, shape.width);
}

export function bandPath(
  pen: Pen,
  at: { x: number; y: number },
  angle: number,
  length: number,
  width: number,
): void {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const [nx, ny] = [(-uy * width) / 2, (ux * width) / 2];
  pen.beginPath();
  pen.moveTo(at.x + nx, at.y + ny);
  pen.lineTo(at.x + ux * length + nx, at.y + uy * length + ny);
  pen.lineTo(at.x + ux * length - nx, at.y + uy * length - ny);
  pen.lineTo(at.x - nx, at.y - ny);
  pen.closePath();
}

/** 내 지속 범위. 무기별 모습은 2B가 만든다. */
export function drawZones(scene: Scene): void {
  const { pen, state } = scene;
  for (const zone of state.zones) {
    shapePath(pen, between(zone, scene.alpha), zone.shape);
    pen.globalAlpha = 0.3 * Math.min(1, zone.life * 4);
    pen.fillStyle = COLOR.mine;
    pen.fill();
    pen.globalAlpha = 1;
  }
}

/** 적 탄과 위험 범위. 예고 중에는 속이 차오르고, 켜지면 진하게 칠한다. */
export function drawHazards(scene: Scene): void {
  const { pen, state } = scene;
  for (const hazard of state.hazards) {
    const at = between(hazard, scene.alpha);
    const waiting = hazard.warn > 0;
    pen.fillStyle = COLOR.danger;
    pen.strokeStyle = COLOR.danger;
    pen.lineWidth = 2;
    shapePath(pen, at, hazard.shape);
    pen.globalAlpha = waiting ? 0.12 : hazard.isBullet ? 1 : 0.45;
    pen.fill();
    pen.globalAlpha = 1;
    pen.stroke();
    if (!waiting) continue;
    pen.globalAlpha = 0.25;
    shapePath(pen, at, hazard.shape, 1 - hazard.warn / hazard.warnTotal);
    pen.fill();
    pen.globalAlpha = 1;
  }
}
