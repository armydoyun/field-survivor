/** 내 범위를 겹치는 순서에 맞춰 그린다. 폭발과 모르는 범위도 여기서 그린다. */
import type { Branch, Point, Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, traceRing, wobbledArc } from './pen-shapes.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { TURN, bandPath, disc, jitter } from './sketch.ts';
import { drawNeedle, drawOrbits } from './zone-compass.ts';
import { drawCrumbs, drawRubber, drawRubPatch } from './zone-rubber.ts';
import { drawStripe } from './zone-stripe.ts';
import { drawTapeStrip } from './zone-tape.ts';
import { drawTack } from './zone-tack.ts';

/** 폭발에서 튀는 작은 점의 수 */
const BLAST_DOTS = 7;

/** 폭발: 피해 범위만큼 옅게 물들고, 고리 하나가 그 끝까지 퍼지며 가늘어진다. */
function drawBlast(scene: Scene, zone: Zone): void {
  const { pen } = scene;
  const { shape } = zone;
  if (shape.type !== 'circle') return;
  const { radius } = shape;
  const at = between(zone, scene.alpha);
  const progress = Math.min(1, Math.max(0, 1 - zone.life / zone.lifeTotal));
  const calm = scene.settings.reducedEffects;
  const strength = (1 - progress) * (calm ? 0.5 : 1);
  const frame = boilFrame(scene, zone.id);
  pen.save();
  pen.translate(at.x, at.y);
  pen.globalAlpha = 0.6 * strength;
  pen.fillStyle = COLOR.mineWash;
  pen.beginPath();
  tracePolygon(pen, wobbledArc(radius, 0, TURN, frame));
  pen.fill();
  const spread = 0.4 + 0.6 * Math.sqrt(progress);
  const thick = 1.5 + Math.min(8, radius * 0.12) * (1 - progress);
  pen.globalAlpha = 0.95 * strength;
  pen.fillStyle = COLOR.mine;
  // 필압으로 굵어진 획의 바깥 끝도 피해 반지름을 넘지 않는다.
  const reach = Math.max(1, radius * spread - thick * 0.7 - 0.8);
  pen.beginPath();
  traceRing(pen, reach, { dash: 0, gap: 0, width: thick, frame });
  pen.fill();
  pen.restore();
  if (!calm) {
    pen.fillStyle = COLOR.mine;
    pen.beginPath();
    for (let dot = 0; dot < BLAST_DOTS; dot += 1) {
      const angle = ((dot + jitter(zone.id + dot) * 0.3) / BLAST_DOTS) * TURN;
      const reach = radius * spread * (0.72 + jitter(dot + 5) * 0.08);
      const size = 1.5 + Math.min(4, radius * 0.045) * (1 - progress);
      const [x, y] = [at.x + Math.cos(angle) * reach, at.y + Math.sin(angle) * reach];
      const corners = Array.from({ length: 9 }, (_, corner) => {
        const turn = (corner / 9) * TURN;
        const far = size * (1 + jitter(zone.id + dot * 7 + corner) * 0.18);
        return { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far };
      });
      tracePolygon(pen, corners);
    }
    pen.fill();
  }
  pen.globalAlpha = 1;
}

/** 모르는 kind의 범위: 기본 도형 */
function drawPlain(scene: Scene, zone: Zone): void {
  const { pen } = scene;
  const at: Point = between(zone, scene.alpha);
  const { shape } = zone;
  if (shape.type === 'circle') disc(pen, at.x, at.y, shape.radius);
  else bandPath(pen, at, shape.angle, shape.length, shape.width);
  const fade = Math.min(1, zone.life * 4);
  pen.globalAlpha = 0.18 * fade;
  pen.fillStyle = COLOR.mine;
  pen.fill();
  pen.globalAlpha = 0.7 * fade;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 1.5;
  pen.stroke();
  pen.globalAlpha = 1;
}

function evolutionOf(scene: Scene, zone: Zone): Branch | null {
  return scene.state.weapons.find((slot) => slot.id === zone.weapon)?.evolution ?? null;
}

/** 따로 그리는 곳이 있는 것: 여기서는 건너뛴다. */
const ELSEWHERE = new Set(['needle', 'tack', 'blast']);

/** 바닥에 깔리는 것: 형광펜 · 테이프 · 지우개 가루와 문지른 자리 · 모르는 범위 */
export function drawZoneFloor(scene: Scene): void {
  for (const zone of scene.state.zones) {
    if (zone.kind === 'stripe') drawStripe(scene, zone, evolutionOf(scene, zone));
    else if (zone.kind === 'tape') drawTapeStrip(scene, zone, evolutionOf(scene, zone));
    else if (zone.kind === 'crumbs') drawCrumbs(scene, zone);
    else if (zone.kind === 'eraser') drawRubPatch(scene, zone);
    else if (!ELSEWHERE.has(zone.kind ?? '')) drawPlain(scene, zone);
  }
}

/** 바닥에 놓인 압정 */
export function drawTacks(scene: Scene): void {
  for (const zone of scene.state.zones) {
    if (zone.kind !== 'tack') continue;
    if (!isVisible(scene, zone, 70)) continue;
    drawTack(scene, zone, evolutionOf(scene, zone));
  }
}

/** 적 위에 떠야 하는 것: 컴퍼스 바늘 · 지우개 · 폭발 */
export function drawZoneTop(scene: Scene): void {
  const needles = scene.state.zones.filter((zone) => zone.kind === 'needle');
  if (needles.length > 0) drawOrbits(scene, needles);
  for (const zone of needles) {
    const radius = zone.shape.type === 'circle' ? Math.round(zone.shape.radius) : 8;
    const big = evolutionOf(scene, zone) === 'A' ? 1.35 : 1;
    drawNeedle(scene, zone, Math.max(7, Math.round(radius * big)));
  }
  for (const zone of scene.state.zones) {
    if (zone.kind === 'eraser') drawRubber(scene, zone, evolutionOf(scene, zone));
    else if (zone.kind === 'blast') drawBlast(scene, zone);
  }
}
