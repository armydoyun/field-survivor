/** 한 번 퍼지거나 오므라드는 고리와, 띠를 따라 번쩍이는 획. */
import { boilFrame } from './boil.ts';
import type { Effects, Ring, Slash } from './effects.ts';
import { traceRing, traceStroke, wobbledLine } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import { bandPath } from './sketch.ts';

function drawRing(scene: Scene, ring: Ring): void {
  const { pen } = scene;
  const progress = ring.age / ring.total;
  // 오므라드는 예고는 가늘고 옅게. 굵은 빨간 원은 아픈 범위로 읽힌다.
  pen.globalAlpha = ring.inward ? 0.6 * (1 - progress * 0.5) : 1 - progress;
  pen.fillStyle = ring.color;
  const width = ring.inward ? 2 : 6 * (1 - progress) + 1;
  const reach = ring.inward ? 1 - 0.7 * progress : Math.sqrt(progress);
  const radius = ring.radius * reach;
  if (radius < 1) return;
  pen.save();
  pen.translate(ring.x, ring.y);
  pen.beginPath();
  traceRing(pen, radius, { dash: 0, gap: 0, width, frame: boilFrame(scene) });
  pen.fill();
  pen.restore();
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
  pen.fillStyle = color;
  const end = { x: x + Math.cos(angle) * length, y: y + Math.sin(angle) * length };
  pen.beginPath();
  traceStroke(pen, wobbledLine({ x, y }, end, boilFrame(scene)), 2 + 4 * left);
  pen.fill();
}

export function drawRings(scene: Scene, fx: Effects): void {
  for (const slash of fx.slashes) drawSlash(scene, slash);
  for (const ring of fx.rings) drawRing(scene, ring);
  scene.pen.globalAlpha = 1;
}
