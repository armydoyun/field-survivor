/** 바닥에 놓인 압정의 그림. */
import type { Branch, Zone } from '../sim/types.ts';
import { COLOR } from './palette.ts';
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

export function drawTack(scene: Scene, zone: Zone, evolution: Branch | null): void {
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
    bend: bendOf(12),
    paint: (brush) => paintTack(brush, evolution),
  });
}
