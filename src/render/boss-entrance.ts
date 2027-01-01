/** 보스의 등장: 밑그림 위로 펜이 선을 그어 완성하고, 이름이 뜬다. */
import { bossData } from '../data/bosses.ts';
import { BOSS_ENTRANCE } from '../data/events.ts';
import { VIEW } from '../data/rules.ts';
import type { BossId, Enemy, Point } from '../sim/types.ts';
import { drawBanner } from './banner.ts';
import { boilFrame } from './boil.ts';
import { drawBossSketch } from './boss-sketch.ts';
import { drawBody } from './enemies.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/** 등장 시간 가운데 긋는 데 쓰는 몫 */
const STROKE = 0.85;
/** 이름이 뜨는 때(등장 시간의 몫)와 형광펜을 긋는 · 사라지는 시간(초) */
const NAME = { at: 0.6, mark: 0.2, fade: 0.3 } as const;
/** 이름이 화면 위에서 이만큼 안으로 들어가면 몸 아래에 적는다(HUD의 시각 · 체력 띠). */
const NAME_ROOM = 130;
/** 그리는 동안 펜이 오르내리는 빠르기 */
const BOB = 16;

/** 촉이 (0, 0)에 닿는 펜 한 자루 */
function paintPen(pen: Pen, color: string): void {
  pen.rotate(0.65);
  pen.lineWidth = 2;
  pen.strokeStyle = COLOR.ink;
  pen.fillStyle = COLOR.paperBright;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(12, -6);
  pen.lineTo(12, 6);
  pen.closePath();
  pen.fill();
  pen.stroke();
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(12, -6, 34, 12, 3);
  pen.fill();
  pen.stroke();
}

function drawPen(scene: Scene, at: Point): void {
  const { pen } = scene;
  pen.save();
  pen.translate(at.x, at.y);
  stamp(pen, scene.sprites, {
    key: `entrance-pen:${scene.ink.main}`,
    size: 100,
    bend: bendOf(20),
    boil: { frame: boilFrame(scene), reach: 30 },
    paint: (brush) => paintPen(brush, scene.ink.main),
  });
  pen.restore();
}

/** 그려지는 중인 보스. 오른쪽부터 먹선이 되고 경계를 펜이 따라간다. */
export function drawEntrance(scene: Scene, enemy: Enemy, at: Point): void {
  const { pen } = scene;
  const { radius, angle } = enemy;
  const time = enemy.entrance ?? 0;
  const drawn = Math.min(1, time / (BOSS_ENTRANCE.time * STROKE));
  const look = { ...at, radius, angle };
  const calm = scene.settings.reducedEffects;
  drawBossSketch(scene, enemy.type, look, 1 - drawn);
  pen.save();
  if (calm) pen.globalAlpha = drawn;
  else {
    const reach = radius * 1.8;
    const edge = at.x + reach - reach * 2 * drawn;
    pen.beginPath();
    pen.rect(edge, at.y - radius * 3, at.x + reach * 2 - edge, radius * 6);
    pen.clip();
  }
  drawBody(scene, enemy.type, look, enemy.id, COLOR.ink);
  pen.restore();
  if (calm || drawn >= 1) return;
  const edge = at.x + radius * 1.5 * (1 - 2 * drawn);
  drawPen(scene, { x: edge, y: at.y + Math.sin(time * BOB) * radius * 0.7 });
}

/** 나타난 보스의 이름. 다 그려질 즈음 떠서 조금 더 남는다. */
export function drawBossNames(scene: Scene): void {
  const calm = scene.settings.reducedEffects;
  for (const enemy of scene.state.enemies) {
    const time = enemy.entrance;
    if (time === undefined || enemy.rank !== 'boss') continue;
    const since = time - BOSS_ENTRANCE.time * NAME.at;
    if (since < 0) continue;
    const left = BOSS_ENTRANCE.time + BOSS_ENTRANCE.linger - time;
    const at = between(enemy, scene.alpha);
    const above = at.y - enemy.radius * 1.5 - 22;
    const high = above - scene.camera.y + VIEW.height / 2 < NAME_ROOM;
    drawBanner(scene, {
      x: at.x,
      y: high ? at.y + enemy.radius * 1.4 + 28 : above,
      text: bossData(enemy.type as BossId).name,
      drawn: calm ? 1 : Math.min(1, since / NAME.mark),
      alpha: Math.min(1, left / NAME.fade),
    });
  }
}
