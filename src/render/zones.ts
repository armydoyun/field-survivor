/** 내 범위를 겹치는 순서에 맞춰 그린다. 모르는 범위도 여기서 그린다. */
import type { Branch, Point, Zone } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { drawBlast } from './zone-blast.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { bandPath, disc } from './sketch.ts';
import { drawNeedle, drawOrbits } from './zone-compass.ts';
import { drawCrumbs, drawRubber, drawRubPatch } from './zone-rubber.ts';
import { drawStripe } from './zone-stripe.ts';
import { drawTapeStrip } from './zone-tape.ts';
import { drawTack } from './zone-tack.ts';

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
