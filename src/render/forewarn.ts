/** 곧 올 것의 예고: 올 자리의 연필 밑그림과, 화면 밖의 자리를 가리키는 화살표. */
import { bossData } from '../data/bosses.ts';
import { enemyData } from '../data/enemies.ts';
import { FOREWARN } from '../data/events.ts';
import { VIEW } from '../data/rules.ts';
import type { ArrivalData } from '../data/schema.ts';
import { stageData } from '../data/stages/index.ts';
import type { Plan, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { edgePoint } from './boss-arrows.ts';
import { drawBossSketch } from './boss-sketch.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import { traceStroke, wobbledLine } from './pen-shapes.ts';
import { isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 밑그림이 다 떠오르는 시간(초) */
const FADE_IN = 0.35;
/** 화살표 셋 사이의 틈과 길이(px) */
const ARROW = { apart: 20, length: 26, head: 8 } as const;

type Coming = { plan: Plan; event: ArrivalData; shown: number };

const ARRIVALS: ReadonlySet<string> = new Set(['ring', 'swarm', 'march', 'boss']);

/** 예고한 것마다 사건과 진하기. '이펙트 줄이기'면 처음부터 다 보인다. */
function coming({ state, settings }: Scene): Coming[] {
  const { events } = stageData(state.config.stage);
  return state.director.plans.flatMap((plan) => {
    const event = events[plan.event];
    if (!event || !ARRIVALS.has(event.type)) return [];
    const since = FOREWARN.lead - (event.at - state.time);
    const shown = settings.reducedEffects ? 1 : Math.min(1, Math.max(0, since / FADE_IN));
    return [{ plan, event: event as ArrivalData, shown }];
  });
}

function paintSpot(pen: Pen, radius: number): void {
  pen.strokeStyle = COLOR.inkSoft;
  pen.lineWidth = 1.4;
  for (let turn = 0; turn < 2; turn += 1) {
    wobblyCircle(pen, radius * (1 - turn * 0.12), 0.16, 11 + turn * 29, 9);
    pen.stroke();
  }
}

/** 작은 적 하나가 올 자리 */
function drawSpot(scene: Scene, at: Point, radius: number): void {
  if (!isVisible(scene, at, radius)) return;
  blit(scene.pen, scene.sprites, at, {
    key: `sketch:${radius}`,
    size: radius * 2.6 + 6,
    bend: bendOf(radius),
    boil: { frame: boilFrame(scene), reach: radius },
    paint: (brush) => paintSpot(brush, radius),
  });
}

/** 포위의 자리를 옅은 점선으로 잇는다. */
function joinRing(pen: Pen, spots: readonly Point[]): void {
  pen.strokeStyle = COLOR.inkSoft;
  pen.lineWidth = 1;
  pen.setLineDash([5, 9]);
  pen.beginPath();
  for (const { x, y } of spots) pen.lineTo(x, y);
  pen.closePath();
  pen.stroke();
  pen.setLineDash([]);
}

/** 바닥의 밑그림. 플레이어를 따라 움직인다. */
export function drawForewarn(scene: Scene): void {
  const { pen, camera } = scene;
  const here = ({ x, y }: Point) => ({ x: camera.x + x, y: camera.y + y });
  for (const { plan, event, shown } of coming(scene)) {
    pen.save();
    pen.globalAlpha = shown * 0.85;
    if (event.type === 'boss') {
      for (const spot of plan.clusters[0]) {
        const angle = Math.atan2(-spot.y, -spot.x);
        const look = { ...here(spot), radius: bossData(event.boss).radius, angle };
        drawBossSketch(scene, event.boss, look, shown);
      }
    } else {
      const { radius } = enemyData(event.enemy);
      if (event.type === 'ring') {
        pen.globalAlpha = shown * 0.4;
        joinRing(pen, plan.clusters[0].map(here));
        pen.globalAlpha = shown * 0.85;
      }
      for (const cluster of plan.clusters) {
        for (const spot of cluster) drawSpot(scene, here(spot), radius);
      }
    }
    pen.restore();
  }
}

/** 화면의 어느 쪽 밖인가. 안이면 null */
function sideOf({ x, y }: Point): string | null {
  const [across, down] = [Math.abs(x) / (VIEW.width / 2), Math.abs(y) / (VIEW.height / 2)];
  if (Math.max(across, down) <= 1) return null;
  if (across > down) return x < 0 ? 'left' : 'right';
  return y < 0 ? 'top' : 'bottom';
}

/** 한 뭉치의 화면 밖 자리를 쪽마다 모은 가운데 */
function outside(cluster: readonly Point[]): Point[] {
  const sides = new Map<string, Point[]>();
  for (const spot of cluster) {
    const side = sideOf(spot);
    if (side) sides.set(side, [...(sides.get(side) ?? []), spot]);
  }
  return [...sides.values()].map((spots) => ({
    x: spots.reduce((sum, spot) => sum + spot.x, 0) / spots.length,
    y: spots.reduce((sum, spot) => sum + spot.y, 0) / spots.length,
  }));
}

/** 그쪽에서 온다: 화면 안쪽을 보는 연필 화살표 셋 */
function drawArrows(scene: Scene, toward: Point): void {
  const { pen } = scene;
  const at = edgePoint(toward.x, toward.y);
  const frame = boilFrame(scene);
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(Math.atan2(-toward.y, -toward.x));
  pen.beginPath();
  for (const row of [-1, 0, 1]) {
    const y = row * ARROW.apart;
    const tip = { x: ARROW.length - Math.abs(row) * 7, y };
    const tail = { x: tip.x - ARROW.length, y };
    traceStroke(pen, wobbledLine(tail, tip, frame + row), 2.4);
    for (const wing of [-1, 1]) {
      const back = { x: tip.x - ARROW.head, y: y + wing * ARROW.head * 0.75 };
      traceStroke(pen, wobbledLine(back, tip, frame), 2.4);
    }
  }
  pen.fill();
  pen.restore();
}

/** 화면 밖의 자리. 세계가 아니라 화면 좌표에 그린다. */
export function drawForewarnArrows(scene: Scene): void {
  const { pen } = scene;
  for (const { plan, shown } of coming(scene)) {
    pen.globalAlpha = shown;
    pen.fillStyle = COLOR.inkSoft;
    for (const cluster of plan.clusters) {
      for (const toward of outside(cluster)) drawArrows(scene, toward);
    }
  }
  pen.globalAlpha = 1;
}
