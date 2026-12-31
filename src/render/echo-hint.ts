/** 덧그리기가 곧 다시 그을 고리를 옅게 미리 보인다. */
import { LOOP } from '../data/rules.ts';
import type { Scene } from './scene.ts';
import { polygonPath } from './sketch.ts';

export function drawEchoHints(scene: Scene): void {
  const { pen, state, ink } = scene;
  for (const echo of state.echoes) {
    const near = 1 - Math.min(1, Math.max(0, echo.timer / LOOP.echoDelay));
    polygonPath(pen, echo.points);
    pen.fillStyle = ink.main;
    pen.globalAlpha = 0.04 + 0.08 * near;
    pen.fill();
    pen.globalAlpha = 0.3 + 0.55 * near;
    pen.strokeStyle = ink.main;
    pen.lineWidth = 2 + 2 * near;
    pen.setLineDash([9, 9]);
    pen.lineDashOffset = -scene.clock * 30;
    pen.stroke();
    pen.setLineDash([]);
    pen.lineDashOffset = 0;
  }
  pen.globalAlpha = 1;
}
