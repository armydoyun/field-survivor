/** 캐릭터의 소품: 게임 안의 내 점 위에 얹는다. 모양 · 크기 · 판정은 점의 것 그대로다. */
import type { CharacterId, Point } from '../../sim/types.ts';
import { boilFrame } from '../boil.ts';
import { bendOf } from '../pen-sprite.ts';
import type { Scene } from '../scene.ts';
import { stamp } from '../sprites.ts';
import { paintClerk } from './clerk.ts';
import { paintDrafter } from './drafter.ts';
import { paintLibrarian } from './librarian.ts';
import { paintPainter } from './painter.ts';
import { paintPrankster } from './prankster.ts';
import { paintProofreader } from './proofreader.ts';
import type { Look } from './strokes.ts';

const LOOKS: Record<CharacterId, Look> = {
  clerk: paintClerk,
  drafter: paintDrafter,
  librarian: paintLibrarian,
  painter: paintPainter,
  prankster: paintPrankster,
  proofreader: paintProofreader,
};

/** 소품의 좌표는 점의 반지름이 이만큼일 때의 것이다. */
const DRAWN_RADIUS = 9;

/** 점의 가운데 at에 얹는다. 라인 보일의 장마다 획이 조금 다르고, '이펙트 줄이기'면 멈춘다. */
export function drawLook(scene: Scene, at: Point): void {
  const { pen, sprites, state } = scene;
  const id = state.config.characterId;
  const { radius } = state.player;
  const frame = boilFrame(scene);
  const grow = radius / DRAWN_RADIUS;
  pen.save();
  pen.translate(at.x, at.y);
  stamp(pen, sprites, {
    key: `look:${id}:${radius}:${frame}`,
    size: radius * 6 + 10,
    // 몸과 같은 만큼 휜다.
    bend: bendOf(radius + DRAWN_RADIUS) / 2,
    paint(brush) {
      brush.scale(grow, grow);
      LOOKS[id](brush, frame);
    },
  });
  pen.restore();
}
