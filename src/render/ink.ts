import { LOOP } from '../data/rules.ts';
import { findLoop } from '../sim/index.ts';
import type { Point } from '../sim/types.ts';
import { COLOR, blend } from './palette.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, polygonPath, smoothPath } from './sketch.ts';

const CHUNKS = 8;
/** 이만큼 다가오면 어디에서 닫힐지 미리 보여 준다(px). */
const HINT_REACH = 60;

/** 머리 쪽이 진하고 굵다. 꼬리로 갈수록 말라 간다. */
function strokeTrail(scene: Scene, points: readonly Point[], ready: boolean): void {
  const { pen } = scene;
  const size = Math.max(1, Math.ceil((points.length - 1) / CHUNKS));
  pen.strokeStyle = ready ? COLOR.mine : COLOR.mineSoft;
  pen.setLineDash(ready ? [] : [3, 9]);
  for (let start = 0; start < points.length - 1; start += size) {
    const fresh = (start + size) / points.length;
    // 투명도로 옅게 하면 토막이 겹치는 자리가 얼룩진다. 색을 섞어 옅게 한다.
    if (ready) pen.strokeStyle = blend(COLOR.mineSoft, COLOR.mine, fresh * 1.4);
    pen.lineWidth = ready ? 3.5 + 2 * Math.min(1, fresh) : 3;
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
  pen.fillStyle = COLOR.mine;
  pen.globalAlpha = 0.05 + 0.1 * near;
  polygonPath(pen, loop.points);
  pen.fill();
  pen.globalAlpha = 0.9;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2.5;
  pen.setLineDash([5, 6]);
  pen.beginPath();
  pen.moveTo(head.x, head.y);
  pen.lineTo(join.x, join.y);
  pen.stroke();
  pen.setLineDash([]);
  disc(pen, join.x, join.y, 6 + 3 * near);
  pen.stroke();
  pen.globalAlpha = 1;
}

export function drawTrail(scene: Scene): void {
  const { trail, player } = scene.state;
  if (trail.length < 1) return;
  const head = between(player, scene.alpha);
  const points = [...trail.points.slice(0, -1), head];
  const ready = trail.cooldown <= 0;
  if (ready) drawHint(scene, head);
  strokeTrail(scene, points, ready);
  if (!ready) return;
  // 선의 끝. 여기까지는 닿을 수 있다는 표시다.
  const { pen } = scene;
  pen.fillStyle = COLOR.paper;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2;
  disc(pen, points[0].x, points[0].y, 4);
  pen.fill();
  pen.stroke();
}
