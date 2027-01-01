/** 보스의 연필 밑그림: 헛돌린 동그라미와 가늠선, 옅은 몸. 예고와 등장이 함께 쓴다. */
import type { FoeId, Mark } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { drawBody } from './enemies.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { TURN, jitter, line } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 비쳐 보이는 몸의 진하기 */
const GHOST = 0.3;

function paintScribble(pen: Pen, radius: number): void {
  pen.strokeStyle = COLOR.inkSoft;
  pen.lineWidth = 1.4;
  for (let turn = 0; turn < 3; turn += 1) {
    const [dx, dy] = [jitter(turn * 3 + 1) * 1.7, jitter(turn * 3 + 2) * 1.7];
    const [wide, high] = [1.08 + 0.1 * jitter(turn + 7), 0.96 + 0.1 * jitter(turn + 9)];
    const from = turn * 2.1;
    pen.beginPath();
    pen.ellipse(
      dx * radius * 0.1,
      dy * radius * 0.1,
      radius * wide,
      radius * high,
      jitter(turn) * 0.5,
      from,
      from + TURN * 0.94,
    );
    pen.stroke();
  }
  const reach = radius * 1.35;
  line(pen, -reach, jitter(4) * 4, reach, jitter(5) * 4);
  line(pen, jitter(6) * 4, -reach, jitter(8) * 4, reach);
}

export function drawBossSketch(scene: Scene, id: FoeId, at: Mark, alpha: number): void {
  const { pen } = scene;
  const { radius } = at;
  pen.save();
  pen.globalAlpha = alpha * GHOST;
  drawBody(scene, id, at, 0, COLOR.inkSoft);
  pen.globalAlpha = alpha;
  blit(pen, scene.sprites, at, {
    key: `boss-sketch:${radius}`,
    size: radius * 3 + 8,
    bend: bendOf(radius),
    boil: { frame: boilFrame(scene), reach: radius },
    paint: (brush) => paintScribble(brush, radius),
  });
  pen.restore();
}
