/** 컴퍼스의 바늘과 바늘이 도는 자취. */
import type { Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { traceRing } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 컴퍼스 바늘이 도는 자취. 바늘이 여러 겹이면 겹마다 그린다. */
export function drawOrbits(scene: Scene, needles: readonly Zone[]): void {
  const { pen, state } = scene;
  const player = between(state.player, scene.alpha);
  const radii = needles.map((zone) => {
    const at = between(zone, scene.alpha);
    return Math.hypot(at.x - player.x, at.y - player.y);
  });
  // 거의 같은 반지름은 한 겹으로 본다.
  const orbits = radii.sort((a, b) => a - b).filter((r, index) => r - (radii[index - 1] ?? 0) > 8);
  // 컴퍼스로 두 번 돌린 선: 옅게 끊긴 원에 살짝 어긋난 가는 원이 겹친다.
  const frame = boilFrame(scene);
  pen.fillStyle = grain(pen, COLOR.mineSoft, 0.28);
  pen.save();
  pen.translate(player.x, player.y);
  for (const [dash, gap, width, off] of [
    [16, 5, 1.9, 0],
    [27, 11, 1, 1.8],
    [9, 31, 0.8, -1.6],
  ] as const) {
    pen.save();
    pen.translate(off * 0.6, -off * 0.4);
    pen.beginPath();
    for (const radius of orbits) {
      if (radius >= 8) traceRing(pen, radius + off, { dash, gap, width, frame }, 1.2);
    }
    pen.fill();
    pen.restore();
  }
  pen.restore();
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

export function drawNeedle(scene: Scene, zone: Zone, radius: number): void {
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
    bend: bendOf(radius),
    boil: { frame: boilFrame(scene, zone.id), reach: radius },
    paint: (brush) => paintNeedle(brush, radius),
  });
}
