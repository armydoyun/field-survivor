/** 상태의 적을 그린다: 정예 테 · 체력 띠 · 멈칫 · 표시 · 빨아들이기. */
import type { Enemy, FoeId, Mark, Point } from '../sim/types.ts';
import { foeLook } from './enemy-art.ts';
import { COLOR } from './palette.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { disc, line, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

const FRAMES = 3;
const FRAMES_PER_SECOND = 5;
/** 보스의 튀어나온 부분까지 담는 그림 칸의 크기(반지름의 배수) */
const BOSS_SHEET = 3.2;
const FOE_SHEET = 2.9;

/** 살아 있는 적과, 지워지는 중인 적의 잔상을 같은 그림으로 그린다. */
export function drawFoe(
  scene: Scene,
  id: FoeId,
  at: Mark,
  seed: number,
  ink: string = COLOR.ink,
): void {
  const frame = Math.floor(scene.clock * FRAMES_PER_SECOND + seed) % FRAMES;
  const look = foeLook(id);
  const angle = look.upright ? 0 : at.angle;
  blit(scene.pen, scene.sprites, at, {
    key: `foe:${id}:${at.radius}:${frame}:${ink}`,
    size: at.radius * (at.radius > 30 ? BOSS_SHEET : FOE_SHEET) + 8,
    angle,
    // 왼쪽을 볼 때 뒤집힌 그림이 되지 않게 한다.
    flip: Math.cos(angle) < 0,
    paint: (brush) => look.paint(brush, at.radius, frame, ink),
  });
}

/** 정예: 도장을 찍은 듯한 두 겹 테와 위의 작은 왕관 */
function drawEliteSeal(scene: Scene, enemy: Enemy, at: Point): void {
  const reach = enemy.radius + 7;
  blit(scene.pen, scene.sprites, at, {
    key: `elite:${reach}`,
    size: reach * 2 + 16,
    angle: scene.clock * 0.6 + enemy.id,
    paint(brush) {
      brush.strokeStyle = COLOR.ink;
      brush.lineWidth = 2.5;
      wobblyCircle(brush, reach, 0.04, 3, 18);
      brush.stroke();
      brush.lineWidth = 1.2;
      brush.setLineDash([3, 5]);
      disc(brush, 0, 0, reach + 4);
      brush.stroke();
    },
  });
}

const CROWN = [
  [-7, 4],
  [-8, -5],
  [-3, -1],
  [0, -7],
  [3, -1],
  [8, -5],
  [7, 4],
];

function paintCrown(pen: Pen): void {
  pen.fillStyle = COLOR.wood;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1.5;
  pen.beginPath();
  for (const [x, y] of CROWN) pen.lineTo(x, y);
  pen.closePath();
  pen.fill();
  pen.stroke();
}

function drawEliteBar(scene: Scene, enemy: Enemy, at: Point): void {
  const { pen, sprites } = scene;
  const width = Math.max(36, enemy.radius * 2);
  const top = at.y - enemy.radius - 18;
  pen.fillStyle = COLOR.paperBright;
  pen.fillRect(at.x - width / 2, top, width, 5);
  pen.fillStyle = COLOR.ink;
  pen.fillRect(at.x - width / 2, top, (width * Math.max(0, enemy.hp)) / enemy.maxHp, 5);
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1;
  pen.strokeRect(at.x - width / 2, top, width, 5);
  blit(pen, sprites, { x: at.x, y: top - 8 }, { key: 'crown', size: 20, paint: paintCrown });
}

/** 멈칫한 적에는 심이 박힌다. */
function drawStatus(scene: Scene, enemy: Enemy, at: Point): void {
  if (enemy.stun <= 0) return;
  const top = { x: at.x, y: at.y - enemy.radius * 0.6 };
  blit(scene.pen, scene.sprites, top, {
    key: 'stuck',
    size: 22,
    angle: 0.35,
    paint(brush) {
      for (const [width, color] of [
        [4.5, COLOR.paperBright],
        [2.4, COLOR.mine],
      ] as const) {
        brush.strokeStyle = color;
        brush.lineWidth = width;
        line(brush, -6, -3, 6, -3);
        line(brush, -6, -3, -6, 4);
        line(brush, 6, -3, 6, 4);
      }
    },
  });
}

/** 형광펜 '표시': 몸 밑에 노란 획 */
function drawMarked(scene: Scene, enemy: Enemy, at: Point): void {
  const reach = enemy.radius;
  blit(scene.pen, scene.sprites, at, {
    key: `marked:${reach}`,
    size: reach * 3 + 8,
    angle: -0.25,
    paint(brush) {
      brush.globalAlpha = 0.75;
      brush.strokeStyle = COLOR.highlight;
      brush.lineWidth = reach * 1.1;
      brush.lineCap = 'butt';
      line(brush, -reach * 1.3, 2, reach * 1.3, -2);
    },
  });
}

/** 파쇄기가 빨아들이는 중: 사방의 종이가 안으로 끌려 들어간다. 위험이라 빨강이다. */
function drawSuction(scene: Scene, enemy: Enemy, at: Point): void {
  const { pen } = scene;
  pen.strokeStyle = COLOR.danger;
  pen.lineWidth = 3;
  pen.beginPath();
  for (let ray = 0; ray < 16; ray += 1) {
    const angle = (ray / 16) * Math.PI * 2 + Math.sin(ray * 7) * 0.2;
    const phase = 1 - ((scene.clock * 1.4 + ray * 0.37) % 1);
    const near = enemy.radius * 1.35 + phase * 170;
    const far = near + 26;
    pen.moveTo(at.x + Math.cos(angle) * near, at.y + Math.sin(angle) * near);
    pen.lineTo(at.x + Math.cos(angle) * far, at.y + Math.sin(angle) * far);
  }
  pen.globalAlpha = 0.55;
  pen.stroke();
  pen.lineWidth = 2;
  pen.globalAlpha = 0.35;
  for (let ring = 0; ring < 2; ring += 1) {
    const phase = 1 - ((scene.clock * 0.9 + ring * 0.5) % 1);
    pen.setLineDash([14, 10]);
    disc(pen, at.x, at.y, enemy.radius * 1.3 + phase * 120);
    pen.stroke();
  }
  pen.setLineDash([]);
  pen.globalAlpha = 1;
}

function drawEnemy(scene: Scene, enemy: Enemy, flashes: ReadonlyMap<number, number>): void {
  const at = between(enemy, scene.alpha);
  const boss = enemy.rank === 'boss';
  const reach = boss ? enemy.radius * 2.2 : enemy.radius * 2;
  if (!isVisible(scene, at, reach)) return;
  if (enemy.marked > 0) drawMarked(scene, enemy, at);
  const ink = flashes.has(enemy.id) ? COLOR.flash : COLOR.ink;
  const look = { ...at, radius: enemy.radius, angle: enemy.angle };
  drawFoe(scene, enemy.type, look, enemy.id, ink);
  drawStatus(scene, enemy, at);
  if (enemy.rank !== 'elite') return;
  drawEliteSeal(scene, enemy, at);
  drawEliteBar(scene, enemy, at);
}

export function drawEnemies(scene: Scene, flashes: ReadonlyMap<number, number>): void {
  for (const enemy of scene.state.enemies) {
    if (enemy.pose === 'suck') drawSuction(scene, enemy, between(enemy, scene.alpha));
  }
  for (const enemy of scene.state.enemies) drawEnemy(scene, enemy, flashes);
}
