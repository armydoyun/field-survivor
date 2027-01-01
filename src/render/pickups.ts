/** 바닥에 떨어진 것: 경험치 · 별 · 도장 상자 · 문구 아이템. */
import type { Pickup } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { drawItem } from './item-art.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, line, star, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit, stamp } from './sprites.ts';

function paintGem(pen: Pen, radius: number): void {
  pen.fillStyle = COLOR.xp;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2;
  pen.rotate(Math.PI / 4);
  pen.beginPath();
  pen.rect(-radius * 0.65, -radius * 0.65, radius * 1.3, radius * 1.3);
  pen.stroke();
  pen.fill();
}

function paintStar(pen: Pen, radius: number): void {
  pen.fillStyle = COLOR.xp;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 3.5;
  star(pen, radius);
  pen.stroke();
  pen.fill();
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1;
  pen.stroke();
}

/** 상자 그림이 차지하는 반지름 */
const CHEST_REACH = 18;

/** 도장 상자: 뚜껑 달린 나무 상자에 파란 도장 자국 */
function paintChest(pen: Pen): void {
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2;
  pen.fillStyle = COLOR.wood;
  pen.beginPath();
  pen.roundRect(-15, -5, 30, 18, 3);
  pen.fill();
  pen.stroke();
  pen.beginPath();
  pen.roundRect(-17, -13, 34, 9, 3);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2;
  wobblyCircle(pen, 6.5, 0.06, 4);
  pen.stroke();
  pen.fillStyle = COLOR.mine;
  star(pen, 3.6);
  pen.fill();
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 3;
  line(pen, -3, -13, 3, -13);
}

function drawChest(scene: Scene, chest: Pickup): void {
  const { pen, sprites } = scene;
  const pulse = (scene.clock * 1.6) % 1;
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2;
  pen.globalAlpha = 0.7 * (1 - pulse);
  disc(pen, 0, 0, 18 + pulse * 22);
  pen.stroke();
  pen.globalAlpha = 1;
  stamp(pen, sprites, {
    key: `chest:${chest.radius}`,
    size: 42,
    bend: bendOf(CHEST_REACH) / 2,
    boil: { frame: boilFrame(scene, chest.id), reach: CHEST_REACH },
    paint: paintChest,
  });
}

export function drawPickups(scene: Scene): void {
  const { pen, sprites, state } = scene;
  for (const pickup of state.pickups) {
    const at = between(pickup, scene.alpha);
    if (!isVisible(scene, at, 40)) continue;
    const bobbing = { x: at.x, y: at.y + Math.sin(scene.clock * 4 + pickup.id) * 1.5 };
    const { kind, radius } = pickup;
    if (kind === 'chest') {
      pen.save();
      pen.translate(bobbing.x, bobbing.y);
      drawChest(scene, pickup);
      pen.restore();
      continue;
    }
    if (kind !== 'xp' && kind !== 'star') {
      drawItem(scene, kind, bobbing, pickup);
      continue;
    }
    blit(pen, sprites, bobbing, {
      key: `pickup:${kind}:${radius}`,
      size: radius * 2 + 10,
      bend: bendOf(radius),
      boil: { frame: boilFrame(scene, pickup.id), reach: radius },
      paint: (brush) => (kind === 'star' ? paintStar : paintGem)(brush, radius),
    });
  }
}
