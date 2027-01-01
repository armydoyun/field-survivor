/** 내 점: 후광 · 테 · 몸 · 바라보는 쪽의 작은 점, 그 위의 캐릭터 소품. */
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { drawLook } from './looks/index.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { disc, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/**
 * 낙서 더미 속에서도 내 자리를 찾을 수 있게 흰 후광과 파란 테를 두른다.
 * 조금씩 다른 그림 세 장을 번갈아 보여 준다. '이펙트 줄이기'면 멈춘다. 자리와 판정은 그대로다.
 */
function drawBody(scene: Scene, radius: number): void {
  const { pen, sprites } = scene;
  const frame = boilFrame(scene);
  const bend = bendOf(radius + 9) / 2;
  const paint = (brush: Pen) => {
    brush.fillStyle = 'rgba(255, 253, 248, 0.85)';
    disc(brush, 0, 0, radius + 9);
    brush.fill();
    brush.strokeStyle = COLOR.mine;
    brush.lineWidth = 2.5;
    wobblyCircle(brush, radius + 9, 0.03, 9 + frame * 20, 16);
    brush.stroke();
    brush.fillStyle = COLOR.mine;
    brush.strokeStyle = COLOR.ink;
    brush.lineWidth = 2;
    wobblyCircle(brush, radius, 0.05, 5 + frame * 20);
    brush.fill();
    brush.stroke();
  };
  stamp(pen, sprites, { key: `player:${radius}:${frame}`, size: radius * 2 + 28, bend, paint });
}

/** 몸과 바라보는 쪽의 작은 점, 소품. 제목 화면의 그림과 고르기 화면의 초상도 쓴다. */
export function drawDot(scene: Scene, at: Point): void {
  const { pen, state } = scene;
  const { radius, facing } = state.player;
  pen.save();
  pen.translate(at.x, at.y);
  drawBody(scene, radius);
  pen.restore();
  pen.fillStyle = COLOR.paperBright;
  disc(pen, at.x + facing.x * 4, at.y + facing.y * 4, 2.4);
  pen.fill();
  drawLook(scene, at);
}
