/** 바닥에 놓인 압정의 그림. */
import type { Branch, Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { traceSketchRing } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, line } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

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

/** 피해 범위의 점선 원. 장마다 따로 구워 둔다. */
function paintReach(pen: Pen, radius: number, frame: number): void {
  pen.fillStyle = grain(pen, COLOR.mineSoft, 0.3);
  pen.beginPath();
  traceSketchRing(pen, radius, frame);
  pen.fill();
}

export function drawTack(scene: Scene, zone: Zone, evolution: Branch | null): void {
  const { pen, sprites } = scene;
  const { shape } = zone;
  const at = between(zone, scene.alpha);
  const frame = boilFrame(scene, zone.id);
  if (shape.type === 'circle') {
    const radius = Math.round(shape.radius);
    blit(pen, sprites, at, {
      key: `tack-reach:${radius}:${frame}`,
      size: radius * 2 + 6,
      paint: (brush) => paintReach(brush, radius, frame),
    });
  }
  blit(pen, sprites, at, {
    key: `tack:${evolution}`,
    size: 34,
    bend: bendOf(12),
    boil: { frame, reach: 12 },
    paint: (brush) => paintTack(brush, evolution),
  });
}
