/** 내 범위를 겹치는 순서에 맞춰 그린다. 폭발과 모르는 범위도 여기서 그린다. */
import type { Branch, Point, Zone } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { bandPath, disc, spikes } from './sketch.ts';
import { stamp } from './sprites.ts';
import { drawNeedle, drawOrbits } from './zone-compass.ts';
import { drawStripe } from './zone-stripe.ts';
import { drawTack } from './zone-tack.ts';

/** 터지는 고리. 수명에 맞춰 커지며 옅어진다. */
function drawBlast(scene: Scene, zone: Zone): void {
  const { pen, sprites } = scene;
  const { shape } = zone;
  if (shape.type !== 'circle') return;
  const at = between(zone, scene.alpha);
  const progress = Math.min(1, Math.max(0, 1 - zone.life / zone.lifeTotal));
  const grow = 0.45 + 0.55 * Math.sqrt(progress);
  const radius = Math.round(shape.radius);
  pen.globalAlpha = (1 - progress) * (scene.settings.reducedEffects ? 0.5 : 0.95);
  pen.save();
  pen.translate(at.x, at.y);
  pen.scale(grow, grow);
  stamp(pen, sprites, `blast:${radius}`, radius * 2 + 12, (brush) => {
    brush.fillStyle = COLOR.mineWash;
    brush.strokeStyle = COLOR.mine;
    brush.lineWidth = 3;
    spikes(brush, radius, 0.72, 11, 13, 0.08);
    brush.globalAlpha = 0.6;
    brush.fill();
    brush.globalAlpha = 1;
    brush.stroke();
  });
  pen.restore();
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

/** 바닥에 깔리는 것: 형광펜과 모르는 범위 */
export function drawZoneFloor(scene: Scene): void {
  for (const zone of scene.state.zones) {
    if (zone.kind === 'stripe') drawStripe(scene, zone, evolutionOf(scene, zone));
    else if (zone.kind !== 'needle' && zone.kind !== 'tack' && zone.kind !== 'blast') {
      drawPlain(scene, zone);
    }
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

/** 적 위에 떠야 하는 것: 컴퍼스 바늘과 폭발 */
export function drawZoneTop(scene: Scene): void {
  const needles = scene.state.zones.filter((zone) => zone.kind === 'needle');
  if (needles.length > 0) drawOrbits(scene, needles);
  for (const zone of needles) {
    const radius = zone.shape.type === 'circle' ? Math.round(zone.shape.radius) : 8;
    const big = evolutionOf(scene, zone) === 'A' ? 1.35 : 1;
    drawNeedle(scene, zone, Math.max(7, Math.round(radius * big)));
  }
  for (const zone of scene.state.zones) {
    if (zone.kind === 'blast') drawBlast(scene, zone);
  }
}
