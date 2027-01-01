/** 문구 아이템의 그림: 사탕 · 빗자루 · 수정액. 바닥에 놓인 것과 수정액 연출이 함께 쓴다. */
import type { ItemId } from '../data/schema.ts';
import type { Pickup, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { TURN, line, polygonPath } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/** 그림이 차지하는 반지름 */
const REACH = 18;

function outline(pen: Pen, fill: string): void {
  pen.fillStyle = fill;
  pen.fill();
  pen.stroke();
}

/** 비틀어 묶은 양 끝이 있는 분홍 사탕 */
function paintCandy(pen: Pen): void {
  for (const side of [-1, 1]) {
    polygonPath(pen, [
      { x: side * 9, y: 0 },
      { x: side * 18, y: -8 },
      { x: side * 16, y: 0 },
      { x: side * 18, y: 8 },
    ]);
    outline(pen, COLOR.mineWash);
  }
  pen.beginPath();
  pen.ellipse(0, 0, 11, 9, 0, 0, TURN);
  outline(pen, COLOR.candy);
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2.5;
  for (const x of [-4, 3]) {
    pen.beginPath();
    pen.moveTo(x + 2, -6);
    pen.quadraticCurveTo(x - 3, 0, x - 1, 6);
    pen.stroke();
  }
}

/** 나무 자루에 파란 끈으로 묶은 노란 빗자루 */
function paintBroom(pen: Pen): void {
  pen.rotate(0.7);
  pen.beginPath();
  pen.roundRect(-2.5, -19, 5, 18, 2.5);
  outline(pen, COLOR.wood);
  polygonPath(pen, [
    { x: -5, y: -1 },
    { x: 5, y: -1 },
    { x: 11, y: 14 },
    { x: 5, y: 12 },
    { x: 0, y: 16 },
    { x: -5, y: 12 },
    { x: -11, y: 14 },
  ]);
  outline(pen, COLOR.highlight);
  pen.lineWidth = 1.2;
  for (const x of [-4, 0, 4]) line(pen, x * 0.6, 3, x * 1.4, 11);
  pen.lineWidth = 2;
  pen.beginPath();
  pen.rect(-6, -3, 12, 4.5);
  outline(pen, COLOR.mine);
}

/** 검은 뚜껑을 한 흰 수정액 병 */
function paintWhiteout(pen: Pen): void {
  pen.rotate(-0.45);
  polygonPath(pen, [
    { x: -4, y: -10 },
    { x: -2, y: -18 },
    { x: 2, y: -18 },
    { x: 4, y: -10 },
  ]);
  outline(pen, COLOR.ink);
  pen.beginPath();
  pen.roundRect(-9, -10, 18, 26, 5);
  outline(pen, COLOR.paperBright);
  pen.beginPath();
  pen.rect(-9, -2, 18, 10);
  outline(pen, COLOR.mine);
  pen.strokeStyle = COLOR.paperBright;
  line(pen, -5, 3, 5, 3);
}

const ART: Record<ItemId, (pen: Pen) => void> = {
  candy: paintCandy,
  broom: paintBroom,
  whiteout: paintWhiteout,
};

/** (0, 0) 가운데에 zoom배로 찍는다. 크게 쓸 것은 그 크기로 구워 흐려지지 않게 한다. */
export function stampItem(scene: Scene, id: ItemId, seed: number, zoom = 1): void {
  stamp(scene.pen, scene.sprites, {
    key: `item:${id}:${zoom}`,
    size: (REACH * 2 + 8) * zoom,
    bend: bendOf(REACH) / 2,
    boil: { frame: boilFrame(scene, seed), reach: REACH * zoom },
    paint: (brush) => {
      brush.scale(zoom, zoom);
      brush.strokeStyle = COLOR.ink;
      brush.lineWidth = 2;
      ART[id](brush);
    },
  });
}

/** 바닥의 아이템: 옅은 그림자 위에 */
export function drawItem(scene: Scene, id: ItemId, at: Point, pickup: Pickup): void {
  const { pen } = scene;
  pen.save();
  pen.translate(at.x, at.y);
  pen.fillStyle = COLOR.inkSoft;
  pen.globalAlpha = 0.22;
  pen.beginPath();
  pen.ellipse(0, REACH - 3, REACH, 5, 0, 0, TURN);
  pen.fill();
  pen.globalAlpha = 1;
  stampItem(scene, id, pickup.id);
  pen.restore();
}
