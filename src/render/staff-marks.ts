/** 오선지의 적에 딸린 표시: 쌍음표의 보, 쉼표의 둘레, 스타카토가 내릴 자리. */
import { PAIR, REST } from '../data/enemies.ts';
import { mateOf, stemTip } from '../sim/index.ts';
import type { Enemy, Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc } from './sketch.ts';
import { blit } from './sprites.ts';

/** 몸이 아프지 않은 자리라 빨강이 아니라 옅은 먹이다. */
function drawDashedRing(scene: Scene, at: Point, radius: number, gap: number): void {
  blit(scene.pen, scene.sprites, at, {
    key: `dashed:${radius}`,
    size: radius * 2 + 8,
    paint(brush) {
      brush.strokeStyle = COLOR.inkSoft;
      brush.lineWidth = 1.8;
      brush.setLineDash([gap * 1.2, gap]);
      disc(brush, 0, 0, radius);
      brush.stroke();
    },
  });
}

/** 두 기둥 끝을 잇는 보. 왼쪽 머리를 그릴 때 한 번만 긋는다. */
function drawBar(scene: Scene, enemy: Enemy): void {
  if (enemy.memory.side > 0) return;
  const mate = mateOf(scene.state, enemy);
  if (!mate) return;
  const from = stemTip(between(enemy, scene.alpha), enemy.radius);
  const to = stemTip(between(mate, scene.alpha), mate.radius);
  if (!isVisible(scene, from, PAIR.span * 2)) return;
  const { pen } = scene;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = PAIR.barWidth;
  pen.beginPath();
  pen.moveTo(from.x, from.y + 1);
  // 손으로 그은 것처럼 가운데가 조금 솟는다.
  pen.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 - 3, to.x, to.y + 1);
  pen.stroke();
}

/** 적보다 아래에 깐다. */
export function drawStaffMarks(scene: Scene): void {
  for (const enemy of scene.state.enemies) {
    if (enemy.type === 'pair') drawBar(scene, enemy);
    if (enemy.type === 'rest') {
      const at = between(enemy, scene.alpha);
      if (isVisible(scene, at, REST.quiet)) drawDashedRing(scene, at, REST.quiet, 7);
    }
    const { landing, radius } = enemy;
    if (landing && isVisible(scene, landing, radius)) drawDashedRing(scene, landing, radius + 2, 5);
  }
}
