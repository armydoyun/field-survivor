/** 덧그리기가 곧 다시 그을 고리를 옅게 미리 보인다. */
import { LOOP } from '../data/rules.ts';
import { traceDashes } from './pen-shapes.ts';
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
    pen.fillStyle = ink.main;
    pen.beginPath();
    const closed = [...echo.points, echo.points[0]];
    const width = 2 + 2 * near;
    traceDashes(pen, closed, { width, dash: 9, gap: 9, phase: scene.clock * 30 });
    pen.fill();
  }
  pen.globalAlpha = 1;
}
