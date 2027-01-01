/** 적 탄의 그림. */
import type { Hazard, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { disc, spikes, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 탄 그림. 어두운 테와 밝은 둘레가 있어 잉크 낙서 속에서도 뜬다. */
function paintBullet(pen: Pen, owner: string, radius: number): void {
  pen.fillStyle = COLOR.paperBright;
  disc(pen, 0, 0, radius + 2.5);
  pen.fill();
  pen.fillStyle = COLOR.danger;
  pen.strokeStyle = COLOR.dangerDark;
  pen.lineWidth = 1.8;
  if (owner === 'crumple') spikes(pen, radius * 1.2, 0.68, 6, 7, 0.12);
  else if (owner === 'shredder') {
    pen.beginPath();
    pen.rect(-radius * 1.3, -radius * 0.65, radius * 2.6, radius * 1.3);
  } else if (owner === 'spill') wobblyCircle(pen, radius * 1.05, 0.18, 12, 8);
  else disc(pen, 0, 0, radius);
  pen.fill();
  pen.stroke();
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
    bend: bendOf(radius),
    boil: { frame: boilFrame(scene, hazard.id), reach: radius + 2.5 },
    paint: (brush) => paintBullet(brush, owner, radius),
  });
}
