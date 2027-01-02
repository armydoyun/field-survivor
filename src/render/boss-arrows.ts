/** 화면 밖의 것의 방향 화살표: 보스(빨강) · 낙서 상자 · 빈칸 · 낱말 카드(파랑). */
import { bossData } from '../data/bosses.ts';
import { VIEW } from '../data/rules.ts';
import type { BossId, Enemy, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR, penFont } from './palette.ts';
import { tracePolygon, traceStroke, wobbledArc, wobbledLine } from './pen-shapes.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';

/** 화면 가장자리에서 표시가 들어오는 거리 */
const INSET = { side: 48, top: 76, bottom: 52 } as const;
/** 왼쪽 위의 무기 · 도구 칸(HUD)을 피한다. */
const HUD_CORNER = { width: 320, height: 140 } as const;

/** 화면 좌표. 화면 가운데에서 보스 쪽으로 가다가 안쪽 테두리에 닿는 곳 */
export function edgePoint(dx: number, dy: number): Point {
  const halfWidth = VIEW.width / 2 - INSET.side;
  const reachY = dy < 0 ? VIEW.height / 2 - INSET.top : VIEW.height / 2 - INSET.bottom;
  const shrink = Math.min(halfWidth / (Math.abs(dx) || 1e-6), reachY / (Math.abs(dy) || 1e-6));
  const at = { x: VIEW.width / 2 + dx * shrink, y: VIEW.height / 2 + dy * shrink };
  if (at.x < HUD_CORNER.width && at.y < HUD_CORNER.height) at.y = HUD_CORNER.height;
  return at;
}

function bossName(boss: Enemy): string {
  try {
    return bossData(boss.type as BossId).name;
  } catch {
    return '보스';
  }
}

function drawArrow(scene: Scene, boss: Enemy, dx: number, dy: number): void {
  const { pen } = scene;
  const at = edgePoint(dx, dy);
  const pulse = 1 + 0.12 * Math.sin(scene.clock * 8);
  pen.save();
  pen.translate(at.x, at.y);
  const frame = boilFrame(scene);
  const ring = wobbledArc(18 * pulse, 0, Math.PI * 2.02, frame);
  pen.fillStyle = COLOR.paperBright;
  pen.beginPath();
  tracePolygon(pen, ring);
  pen.fill();
  pen.fillStyle = COLOR.danger;
  pen.beginPath();
  traceStroke(pen, ring, 3);
  pen.fill();
  pen.fillStyle = COLOR.danger;
  const face = penFont(frame);
  pen.font = `700 22px ${face}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('!', 0, 1);
  pen.save();
  pen.rotate(Math.atan2(dy, dx));
  const corners = [
    { x: 36 * pulse, y: 0 },
    { x: 22 * pulse, y: -11 },
    { x: 22 * pulse, y: 11 },
  ];
  pen.beginPath();
  tracePolygon(
    pen,
    corners.flatMap((from, index) => wobbledLine(from, corners[(index + 1) % 3], frame)),
  );
  pen.fill();
  pen.restore();
  // 이름은 화면 안쪽에 적는다.
  const inward = at.y > VIEW.height / 2 ? -34 : 34;
  pen.font = `700 14px ${face}`;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 4;
  const x = at.x < 80 ? 22 : at.x > VIEW.width - 80 ? -22 : 0;
  pen.strokeText(bossName(boss), x, inward);
  pen.fillStyle = COLOR.ink;
  pen.fillText(bossName(boss), x, inward);
  pen.restore();
}

/** 화면 밖 보스의 방향. 세계가 아니라 화면 좌표에 그린다. */
export function drawBossArrows(scene: Scene): void {
  for (const enemy of scene.state.enemies) {
    if (enemy.rank !== 'boss' || enemy.hp <= 0) continue;
    const at = between(enemy, scene.alpha);
    const [dx, dy] = [at.x - scene.camera.x, at.y - scene.camera.y];
    const inside =
      Math.abs(dx) < VIEW.width / 2 + enemy.radius * 0.3 &&
      Math.abs(dy) < VIEW.height / 2 + enemy.radius * 0.3;
    if (!inside) drawArrow(scene, enemy, dx, dy);
  }
}

/** 화면 밖의 상자 · 빈칸 쪽에 작은 파란 화살표. 화면 좌표에 그린다. */
export function drawMineArrows(scene: Scene, targets: readonly Point[]): void {
  const { pen, camera } = scene;
  const frame = boilFrame(scene);
  for (const target of targets) {
    const [dx, dy] = [target.x - camera.x, target.y - camera.y];
    if (Math.abs(dx) < VIEW.width / 2 && Math.abs(dy) < VIEW.height / 2) continue;
    const at = edgePoint(dx, dy);
    pen.save();
    pen.translate(at.x, at.y);
    pen.rotate(Math.atan2(dy, dx));
    pen.fillStyle = COLOR.mine;
    pen.beginPath();
    for (const wing of [-1, 1]) {
      traceStroke(pen, wobbledLine({ x: 2, y: wing * 9 }, { x: 14, y: 0 }, frame), 3);
    }
    traceStroke(pen, wobbledLine({ x: -8, y: 0 }, { x: 12, y: 0 }, frame), 3);
    pen.fill();
    pen.restore();
  }
}
