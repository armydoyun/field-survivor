/** 플레이어가 지나온 잉크 선과 '곧 닫힘' 예고. */
import { LOOP } from '../data/rules.ts';
import { findLoop } from '../sim/index.ts';
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { drawPenLine } from './pen-line.ts';
import { traceDashes, traceStroke, wobbledArc, wobbledLine } from './pen-shapes.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, polygonPath, smoothPath } from './sketch.ts';

/** 쉬는 점선을 나누는 토막 */
const CHUNKS = 8;
/** 머리 쪽이 굵다. 꼬리로 갈수록 말라 간다. */
const INKED = { tail: 3.5, head: 5.5 };
/** 이만큼 다가오면 어디에서 닫힐지 미리 보여 준다(px). */
const HINT_REACH = 60;

/** 머리 자리를 화면의 자리로 바꾼 선 */
function trailPoints(scene: Scene): Point[] {
  const { trail, player } = scene.state;
  return [...trail.points.slice(0, -1), between(player, scene.alpha)];
}

/** 올가미를 다시 쓸 수 있을 때까지: 옅은 점선 */
function strokeResting(scene: Scene, points: readonly Point[]): void {
  const { pen } = scene;
  const size = Math.max(1, Math.ceil((points.length - 1) / CHUNKS));
  pen.strokeStyle = scene.ink.soft;
  pen.setLineDash([3, 9]);
  pen.lineWidth = 3;
  for (let start = 0; start < points.length - 1; start += size) {
    pen.beginPath();
    smoothPath(pen, points.slice(start, start + size + 1));
    pen.stroke();
  }
  pen.setLineDash([]);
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

/** 형광펜 완성형 '굵은 마커': 내 잉크 선 자체가 형광으로 칠해진다. */
function drawGlow(scene: Scene, points: readonly Point[]): void {
  const marker = scene.state.weapons.find((slot) => slot.id === 'marker');
  if (marker?.evolution !== 'A') return;
  const { pen } = scene;
  pen.globalAlpha = 0.55;
  pen.strokeStyle = COLOR.highlight;
  pen.lineWidth = 18;
  pen.beginPath();
  smoothPath(pen, points);
  pen.stroke();
  pen.globalAlpha = 1;
}

/** 도구 '풀': 선 둘레에 끈적한 자국. 닿은 적이 느려진다는 표시다. */
function drawGlue(scene: Scene, points: readonly Point[]): void {
  if (scene.state.mods.inkSlow >= 0) return;
  const { pen } = scene;
  pen.globalAlpha = 0.5;
  pen.strokeStyle = scene.ink.soft;
  pen.lineWidth = 13;
  pen.beginPath();
  smoothPath(pen, points);
  pen.stroke();
  pen.globalAlpha = 1;
}

export function drawTrail(scene: Scene): void {
  const { trail } = scene.state;
  if (trail.length < 1) return;
  const points = trailPoints(scene);
  const ready = trail.cooldown <= 0;
  drawGlow(scene, points);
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
