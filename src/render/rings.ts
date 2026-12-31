/** 한 번 퍼지거나 오므라드는 고리와, 띠를 따라 번쩍이는 획. */
import type { Effects, Ring, Slash } from './effects.ts';
import type { Scene } from './scene.ts';
import { bandPath, disc, line } from './sketch.ts';

function drawRing(scene: Scene, ring: Ring): void {
  const { pen } = scene;
  const progress = ring.age / ring.total;
  // 오므라드는 예고는 가늘고 옅게. 굵은 빨간 원은 아픈 범위로 읽힌다.
  pen.globalAlpha = ring.inward ? 0.6 * (1 - progress * 0.5) : 1 - progress;
  pen.strokeStyle = ring.color;
  pen.lineWidth = ring.inward ? 2 : 6 * (1 - progress) + 1;
  const reach = ring.inward ? 1 - 0.7 * progress : Math.sqrt(progress);
  disc(pen, ring.x, ring.y, ring.radius * reach);
  pen.stroke();
}

function drawSlash(scene: Scene, slash: Slash): void {
  const { pen } = scene;
  const left = 1 - slash.age / slash.total;
  const { x, y, angle, length, width, color } = slash;
  pen.globalAlpha = 0.5 * left;
  pen.fillStyle = color;
  bandPath(pen, slash, angle, length, width * left);
  pen.fill();
  pen.globalAlpha = left;
  pen.strokeStyle = color;
  pen.lineWidth = 2 + 4 * left;
  line(pen, x, y, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
}

export function drawRings(scene: Scene, fx: Effects): void {
  for (const slash of fx.slashes) drawSlash(scene, slash);
  for (const ring of fx.rings) drawRing(scene, ring);
  scene.pen.globalAlpha = 1;
}
