/** 화면 전체를 덮는 연출: 피격 테두리. */
import { VIEW } from '../data/rules.ts';
import type { Scene } from './scene.ts';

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
