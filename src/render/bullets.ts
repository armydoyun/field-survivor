/** 적 탄의 그림. */
import type { Hazard, Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { disc, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 종이 뭉치 탄의 밝은 구김선. 둥근 점이 찍힌 다른 탄과 구별된다. */
function paintCreases(pen: Pen, radius: number): void {
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = Math.max(1.2, radius * 0.2);
  pen.beginPath();
  pen.moveTo(-radius * 0.75, -radius * 0.2);
  pen.quadraticCurveTo(-radius * 0.3, -radius * 0.25, 0, radius * 0.1);
  pen.quadraticCurveTo(radius * 0.4, 0, radius * 0.6, -radius * 0.4);
  pen.moveTo(0, radius * 0.1);
  pen.quadraticCurveTo(-radius * 0.1, radius * 0.4, radius * 0.1, radius * 0.7);
  pen.stroke();
}

/** 탄 그림. 어두운 테와 밝은 둘레가 있어 잉크 낙서 속에서도 뜬다. */
function paintBullet(pen: Pen, owner: string, radius: number): void {
  pen.fillStyle = COLOR.paperBright;
  disc(pen, 0, 0, radius + 2.5);
  pen.fill();
  pen.fillStyle = COLOR.danger;
  pen.strokeStyle = COLOR.dangerDark;
  pen.lineWidth = 1.8;
  if (owner === 'crumple') wobblyCircle(pen, radius * 1.15, 0.2, 7, 9);
  else if (owner === 'shredder') {
    pen.beginPath();
    pen.rect(-radius * 1.3, -radius * 0.65, radius * 2.6, radius * 1.3);
  } else if (owner === 'spill') wobblyCircle(pen, radius * 1.05, 0.18, 12, 8);
  else disc(pen, 0, 0, radius);
  pen.fill();
  pen.stroke();
  if (owner === 'crumple') {
    paintCreases(pen, radius);
    return;
  }
  pen.fillStyle = COLOR.paperBright;
  disc(pen, -radius * 0.3, -radius * 0.3, Math.max(1, radius * 0.22));
  pen.fill();
}

/** 둥근 탄 하나 */
export function drawBullet(scene: Scene, hazard: Hazard, at: Point, size: number): void {
  const { pen, sprites } = scene;
  const { owner } = hazard;
  const radius = Math.round(size * 2) / 2;
  const turning = owner === 'crumple' || owner === 'spill';
  const angle = turning ? scene.clock * 6 + hazard.id : Math.atan2(hazard.vy, hazard.vx || 1e-6);
  blit(pen, sprites, at, {
    key: `bullet:${owner}:${radius}`,
    size: radius * 3 + 10,
    angle,
    paint: (brush) => paintBullet(brush, owner, radius),
  });
}
