/** 내 범위의 그림: 형광펜 띠 · 컴퍼스 바늘 · 압정 · 폭발. */
import type { Branch, Point, Zone } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { bandPath, disc, jitter, line, spikes } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit, stamp } from './sprites.ts';

/** 형광펜이 칠해지는 데 걸리는 시간 */
const PAINT_TIME = 0.12;

/** 형광펜 띠. 겹쳐 칠한 결이 보이게 두 번 긋는다. 모든 것의 아래에 깔린다. */
function drawStripe(scene: Scene, zone: Zone, evolution: Branch | null): void {
  const { pen } = scene;
  const { shape } = zone;
  if (shape.type !== 'band') return;
  const at = between(zone, scene.alpha);
  if (!isVisible(scene, at, shape.length + shape.width)) return;
  const painted = Math.min(1, (zone.lifeTotal - zone.life) / PAINT_TIME + 0.35);
  const fade = Math.min(1, zone.life * 3);
  pen.fillStyle = COLOR.highlight;
  pen.globalAlpha = 0.34 * fade;
  bandPath(pen, at, shape.angle, shape.length * painted, shape.width);
  pen.fill();
  pen.globalAlpha = 0.28 * fade;
  const shift = jitter(zone.id) * 3;
  const start = { x: at.x + shift, y: at.y - shift };
  bandPath(pen, start, shape.angle, shape.length * painted * 0.96, shape.width * 0.5);
  pen.fill();
  if (evolution === 'B') {
    pen.globalAlpha = 0.8 * fade;
    pen.strokeStyle = COLOR.mine;
    pen.lineWidth = 2;
    pen.setLineDash([2, 12]);
    bandPath(pen, at, shape.angle, shape.length * painted, shape.width);
    pen.stroke();
    pen.setLineDash([]);
  }
  pen.globalAlpha = 1;
}

/** 컴퍼스 바늘이 도는 자취. 바늘이 여러 겹이면 겹마다 그린다. */
function drawOrbits(scene: Scene, needles: readonly Zone[]): void {
  const { pen, state } = scene;
  const player = between(state.player, scene.alpha);
  const radii = needles.map((zone) => {
    const at = between(zone, scene.alpha);
    return Math.hypot(at.x - player.x, at.y - player.y);
  });
  // 거의 같은 반지름은 한 겹으로 본다.
  const orbits = radii.sort((a, b) => a - b).filter((r, index) => r - (radii[index - 1] ?? 0) > 8);
  pen.strokeStyle = COLOR.mineSoft;
  pen.lineWidth = 1.5;
  pen.setLineDash([4, 9]);
  for (const radius of orbits) {
    if (radius < 8) continue;
    disc(pen, player.x, player.y, radius);
    pen.stroke();
  }
  pen.setLineDash([]);
}

/** 컴퍼스 다리: 앞이 뾰족한 금속 바늘. 오른쪽을 본다. */
function paintNeedle(pen: Pen, radius: number): void {
  pen.fillStyle = COLOR.steel;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1.8;
  pen.beginPath();
  pen.moveTo(radius * 1.35, 0);
  pen.lineTo(-radius * 0.2, -radius * 0.55);
  pen.lineTo(-radius * 1.1, -radius * 0.3);
  pen.lineTo(-radius * 1.1, radius * 0.3);
  pen.lineTo(-radius * 0.2, radius * 0.55);
  pen.closePath();
  pen.fill();
  pen.stroke();
  pen.fillStyle = COLOR.mine;
  disc(pen, -radius * 0.45, 0, radius * 0.32);
  pen.fill();
  pen.stroke();
}

function drawNeedle(scene: Scene, zone: Zone, radius: number): void {
  const { pen, sprites, state } = scene;
  const at = between(zone, scene.alpha);
  const player = between(state.player, scene.alpha);
  // 도는 쪽을 보게 눕힌다. 직전 자리에서 온 방향이 있으면 그것을 따른다.
  const moved = Math.hypot(zone.x - zone.px, zone.y - zone.py) > 0.01;
  const angle = moved
    ? Math.atan2(zone.y - zone.py, zone.x - zone.px)
    : Math.atan2(at.y - player.y, at.x - player.x) + Math.PI / 2;
  blit(pen, sprites, at, {
    key: `needle:${radius}`,
    size: radius * 3 + 8,
    angle,
    paint: (brush) => paintNeedle(brush, radius),
  });
}

/** 위에서 본 압정. 상자 압정은 네모 머리, 자석 압정은 말굽 모양이다. */
function paintTack(pen: Pen, evolution: Branch | null): void {
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2;
  pen.fillStyle = COLOR.mine;
  if (evolution === 'A') {
    for (let spoke = 0; spoke < 8; spoke += 1) {
      const angle = (spoke / 8) * Math.PI * 2;
      line(pen, 0, 0, Math.cos(angle) * 14, Math.sin(angle) * 14);
    }
    pen.beginPath();
    pen.roundRect(-8, -8, 16, 16, 3);
  } else if (evolution === 'B') {
    pen.beginPath();
    pen.arc(0, -1, 10, Math.PI, 0);
    pen.lineTo(10, 9);
    pen.lineTo(4, 9);
    pen.lineTo(4, -1);
    pen.arc(0, -1, 4, 0, Math.PI, true);
    pen.lineTo(-4, 9);
    pen.lineTo(-10, 9);
    pen.closePath();
  } else disc(pen, 0, 0, 7.5);
  pen.fill();
  pen.stroke();
  pen.fillStyle = COLOR.paperBright;
  disc(pen, evolution === 'B' ? 0 : -2, evolution === 'B' ? -7 : -2, 2.2);
  pen.fill();
}

function drawTack(scene: Scene, zone: Zone, evolution: Branch | null): void {
  const { pen, sprites } = scene;
  const { shape } = zone;
  const at = between(zone, scene.alpha);
  if (shape.type === 'circle') {
    pen.strokeStyle = COLOR.mineSoft;
    pen.lineWidth = 1.2;
    pen.setLineDash([3, 7]);
    disc(pen, at.x, at.y, shape.radius);
    pen.stroke();
    pen.setLineDash([]);
  }
  blit(pen, sprites, at, {
    key: `tack:${evolution}`,
    size: 34,
    paint: (brush) => paintTack(brush, evolution),
  });
}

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
