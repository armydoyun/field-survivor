/** 플레이어가 지나온 잉크 선과 '곧 닫힘' 예고. */
import { LOOP } from '../data/rules.ts';
import { findLoop } from '../sim/index.ts';
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { drawPenLine } from './pen-line.ts';
import { drawGlue, drawMarkerGlow } from './trail-coating.ts';
import { spacedSpots, traceDashes, traceStroke, wobbledArc, wobbledLine } from './pen-shapes.ts';
import { ripple } from './pen-stroke.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, polygonPath, smoothPath } from './sketch.ts';

/** 머리 쪽이 굵다. 꼬리로 갈수록 말라 간다. */
const INKED = { tail: 3.5, head: 5.5 };
/** 이만큼 다가오면 어디에서 닫힐지 미리 보여 준다(px). */
const HINT_REACH = 60;

/** 머리 자리를 화면의 자리로 바꾼 선 */
function trailPoints(scene: Scene): Point[] {
  const { trail, player } = scene.state;
  return [...trail.points.slice(0, -1), between(player, scene.alpha)];
}

/** 올가미를 다시 쓸 수 있을 때까지: 연필로 톡톡 끊어 그은 옅은 선 */
function strokeResting(scene: Scene, points: readonly Point[]): void {
  const { pen } = scene;
  const spots = spacedSpots(points, 3);
  pen.fillStyle = grain(pen, scene.ink.soft, 0.2);
  pen.beginPath();
  for (let from = 0; from + 2 < spots.length; from += 4) {
    const dash = spots.slice(from, from + 3).map(({ x, y }) => ({
      x: x + ripple(x, y, 0.23, 2) * 1.1,
      y: y + ripple(y, x, 0.23, 6) * 1.1,
    }));
    traceStroke(pen, dash, 3.1);
  }
  pen.fill();
}

/** 곧 닫힐 고리: 안을 옅게 칠하고 머리에서 닫힐 자리까지 점선을 잇는다. */
function drawHint(scene: Scene, head: Point): void {
  const loop = findLoop(scene.state.trail.points, HINT_REACH);
  if (!loop) return;
  const { pen } = scene;
  const near = 1 - (loop.gap - LOOP.reach) / (HINT_REACH - LOOP.reach);
  const [join] = loop.points;
  pen.fillStyle = scene.ink.main;
  pen.globalAlpha = 0.05 + 0.1 * near;
  polygonPath(pen, loop.points);
  pen.fill();
  pen.globalAlpha = 0.9;
  pen.fillStyle = scene.ink.main;
  pen.beginPath();
  const frame = boilFrame(scene);
  traceDashes(pen, wobbledLine(head, join, frame), { width: 2.5, dash: 5, gap: 6 });
  const radius = 6 + 3 * near;
  const ring = wobbledArc(radius, 0, Math.PI * 2.1, frame, 0.5);
  traceStroke(
    pen,
    ring.map(({ x, y }) => ({ x: x + join.x, y: y + join.y })),
    2.5,
  );
  pen.fill();
  pen.globalAlpha = 1;
}

export function drawTrail(scene: Scene): void {
  const { trail } = scene.state;
  if (trail.length < 1) return;
  const points = trailPoints(scene);
  const ready = trail.cooldown <= 0;
  drawMarkerGlow(scene, points);
  drawGlue(scene, points);
  if (!ready) {
    strokeResting(scene, points);
    return;
  }
  drawHint(scene, points[points.length - 1]);
  drawPenLine(scene.pen, points, scene.ink, INKED);
  // 선의 끝. 여기까지는 닿을 수 있다는 표시다.
  const { pen } = scene;
  pen.fillStyle = COLOR.paper;
  pen.strokeStyle = scene.ink.main;
  pen.lineWidth = 2;
  disc(pen, points[0].x, points[0].y, 4);
  pen.fill();
  pen.stroke();
}

/** 적에게 덮여도 선이 어디를 지났는지 보이게 위에 한 겹 옅게 긋는다. */
export function drawTrailOver(scene: Scene): void {
  const { trail } = scene.state;
  if (trail.length < 1 || trail.cooldown > 0) return;
  const { pen } = scene;
  pen.globalAlpha = 0.45;
  pen.strokeStyle = scene.ink.main;
  pen.lineWidth = 2;
  pen.beginPath();
  smoothPath(pen, trailPoints(scene));
  pen.stroke();
  pen.globalAlpha = 1;
}
