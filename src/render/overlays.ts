/** 화면 전체를 덮는 연출: 피격 테두리 · 올가미 물들임 · 퍼지는 고리. */
import { VIEW } from '../data/rules.ts';
import { TINT_TIME } from './effects.ts';
import type { Effects } from './effects.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { disc } from './sketch.ts';

export function drawHurt(scene: Scene, strength: number): void {
  if (strength <= 0) return;
  const { pen } = scene;
  const { width, height } = VIEW;
  const edge = pen.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.45,
    width / 2,
    height / 2,
    width * 0.6,
  );
  const peak = scene.settings.reducedEffects ? 0.2 : 0.35;
  edge.addColorStop(0, 'rgba(214, 69, 69, 0)');
  edge.addColorStop(1, `rgba(214, 69, 69, ${peak * strength})`);
  pen.fillStyle = edge;
  pen.fillRect(0, 0, width, height);
}

export function drawTint(scene: Scene, left: number): void {
  if (left <= 0) return;
  const { pen } = scene;
  pen.globalAlpha = 0.12 * (left / TINT_TIME);
  pen.fillStyle = COLOR.mine;
  pen.fillRect(0, 0, VIEW.width, VIEW.height);
  pen.globalAlpha = 1;
}

export function drawRings(scene: Scene, fx: Effects): void {
  const { pen } = scene;
  for (const ring of fx.rings) {
    const progress = ring.age / ring.total;
    pen.globalAlpha = 1 - progress;
    pen.strokeStyle = ring.color;
    pen.lineWidth = 6 * (1 - progress) + 1;
    disc(pen, ring.x, ring.y, ring.radius * Math.sqrt(progress));
    pen.stroke();
  }
  pen.globalAlpha = 1;
}
