/** 상태의 적을 그린다: 정예 테 · 체력 띠 · 멈칫 · 표시 · 빨아들이기. 입히는 것은 몸에만 입힌다. */
import { isChecked, isEntering, isHushed } from '../sim/index.ts';
import type { Enemy, FoeId, Mark, Point } from '../sim/types.ts';
import { foeLook } from './enemy-art.ts';
import { boilFrame } from './boil.ts';
import { drawEntrance } from './boss-entrance.ts';
import { drawHealthBar } from './health-bar.ts';
import { grain } from './grain.ts';
import { drawCheck, drawEllipsis } from './habit-tags.ts';
import { drawDabs } from './paint-pool.ts';
import { drawPendulum } from './metronome-art.ts';
import { COLOR } from './palette.ts';
import { traceRing, traceStroke, wobbledLine } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { drawRubCrumbs } from './rub-coat.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { line, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';
import { drawTapePatch } from './tape-patch.ts';
import { wearLook } from './wear-timing.ts';
import type { Wears } from './wear-timing.ts';
import { putWorn, wornOf } from './worn-layers.ts';
import type { Worn, WornEffects } from './worn-layers.ts';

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
  worn: Worn | null = null,
): void {
  // '이펙트 줄이기'면 적 · 보스도 첫 장에서 멈춘다.
  const beat = Math.floor(scene.clock * FRAMES_PER_SECOND + seed) % FRAMES;
  const frame = scene.settings.reducedEffects ? 0 : beat;
  const look = foeLook(id);
  const angle = look.upright ? 0 : at.angle;
  const rise = (look.rise ?? 0) * at.radius;
  const sheet = look.sheet ?? (at.radius > 30 ? BOSS_SHEET : FOE_SHEET);
  const body = {
    key: `foe:${id}:${at.radius}:${frame}:${ink}`,
    size: at.radius * sheet + 8,
    angle,
    // 왼쪽을 볼 때 뒤집힌 그림이 되지 않게 한다.
    flip: Math.cos(angle) < 0,
    bend: bendOf(at.radius),
    paint(brush: Pen) {
      brush.translate(0, rise);
      look.paint(brush, at.radius, frame, ink);
    },
  };
  const where = { x: at.x, y: at.y - rise };
  const fit = { reach: reachOf(at.radius), radius: at.radius, centerY: rise };
  putWorn(scene.pen, worn, fit, (finish, slice) =>
    blit(scene.pen, scene.sprites, where, finish ? { ...body, finish } : body, slice),
  );
}

/** 몸이 좌우로 뻗는 폭. 입히는 것은 이 폭을 왼쪽부터 긋는다. */
const reachOf = (radius: number): number => radius * 1.5 + 3;

/** 몸 하나. 메트로놈은 추까지. worn은 몸이 입은 것이다. */
export function drawBody(
  scene: Scene,
  id: FoeId,
  look: Mark,
  seed: number,
  ink: string,
  tilt = 0,
  worn: Worn | null = null,
): void {
  drawFoe(scene, id, look, seed, ink, worn);
  if (id === 'metronome') drawPendulum(scene, look, tilt, ink, worn);
}

/** 멈춘 적의 진하기 */
const HUSHED_ALPHA = 0.45;

/** 정예: 몸을 두른 테 하나 */
function drawEliteRing(scene: Scene, enemy: Enemy, at: Point): void {
  const reach = enemy.radius + 7;
  blit(scene.pen, scene.sprites, at, {
    key: `elite:${reach}`,
    size: reach * 2 + 12,
    angle: scene.clock * 0.6 + enemy.id,
    bend: bendOf(reach),
    paint(brush) {
      brush.strokeStyle = COLOR.ink;
      brush.lineWidth = 2.5;
      wobblyCircle(brush, reach, 0.04, 3, 18);
      brush.stroke();
    },
  });
}

function drawEliteBar(scene: Scene, enemy: Enemy, at: Point): void {
  const width = Math.max(36, enemy.radius * 2);
  const [left, top] = [at.x - width / 2, at.y - enemy.radius - 20];
  const ratio = Math.max(0, enemy.hp) / enemy.maxHp;
  drawHealthBar(scene, { left, top, width, ratio, frame: boilFrame(scene, enemy.id) });
}

/** 테이프에 붙은 적에는 테이프 조각이, 그 밖에 멈칫한 적에는 심이 박힌다. */
function drawStatus(scene: Scene, enemy: Enemy, at: Point): void {
  if (drawTapePatch(scene, enemy, at) || enemy.stun <= 0) return;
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

/** 표시를 칠하는 세 번의 획: [높이, 시작, 끝, 굵기, 진하기]. 적 반지름의 배 */
const MARK_STROKES = [
  [-0.55, -1, 0.9, 0.62, 0.75],
  [0.05, -1.3, 1.25, 0.7, 0.8],
  [0.62, -0.85, 1.05, 0.55, 0.65],
] as const;

/** 형광펜으로 두세 번 휙 그어 동그랗게 칠한 자국 */
function paintMarked(pen: Pen, reach: number): void {
  pen.fillStyle = grain(pen, COLOR.highlight, 0.3);
  for (const [y, from, to, width, alpha] of MARK_STROKES) {
    pen.globalAlpha = alpha;
    pen.beginPath();
    const points = [
      { x: from * reach, y: y * reach + 2 },
      { x: 0, y: y * reach - 1 },
      { x: to * reach, y: y * reach - 2.5 },
    ];
    traceStroke(pen, points, width * reach);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

/** 형광펜 '표시': 몸 밑에 노란 자국 */
function drawMarked(scene: Scene, enemy: Enemy, at: Point): void {
  const reach = enemy.radius;
  blit(scene.pen, scene.sprites, at, {
    key: `marked:${reach}`,
    size: reach * 3 + 8,
    angle: -0.25,
    paint: (brush) => paintMarked(brush, reach),
  });
}

/** 파쇄기가 빨아들이는 중: 사방의 종이가 안으로 끌려 들어간다. 위험이라 빨강이다. */
function drawSuction(scene: Scene, enemy: Enemy, at: Point): void {
  const { pen } = scene;
  const frame = boilFrame(scene, enemy.id);
  pen.save();
  pen.translate(at.x, at.y);
  pen.fillStyle = COLOR.danger;
  pen.beginPath();
  for (let ray = 0; ray < 16; ray += 1) {
    const angle = (ray / 16) * Math.PI * 2 + Math.sin(ray * 7) * 0.2;
    const phase = 1 - ((scene.clock * 1.4 + ray * 0.37) % 1);
    const near = enemy.radius * 1.35 + phase * 170;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const from = { x: cos * near, y: sin * near };
    const to = { x: cos * (near + 26), y: sin * (near + 26) };
    traceStroke(pen, wobbledLine(from, to, frame), 3);
  }
  pen.globalAlpha = 0.55;
  pen.fill();
  pen.globalAlpha = 0.35;
  for (let ring = 0; ring < 2; ring += 1) {
    const phase = 1 - ((scene.clock * 0.9 + ring * 0.5) % 1);
    pen.beginPath();
    traceRing(pen, enemy.radius * 1.3 + phase * 120, { dash: 14, gap: 10, width: 2, frame });
    pen.fill();
  }
  pen.globalAlpha = 1;
  pen.restore();
}

/** 적에게 남은 연출: 번쩍임과 몸에 입은 것 */
export interface FoeEffects extends WornEffects {
  flashes: ReadonlyMap<number, number>;
  dabs: Wears;
}

/** 버릇이 남긴 표시: 멈춘 '…' · 교정 표시 · 물감 방울 */
function drawHabitTags(scene: Scene, enemy: Enemy, at: Point, dabs: Wears): void {
  const { time } = scene.state;
  const { radius, id } = enemy;
  const dab = wearLook(dabs, id, time, scene.settings.reducedEffects);
  if (dab) drawDabs(scene, at, { radius, seed: id, alpha: dab.alpha });
  if (isChecked(enemy, time)) {
    drawCheck(scene, at, { radius, seed: id, left: enemy.memory.checked - time });
  }
  if (isHushed(enemy, time)) drawEllipsis(scene, at, radius, id);
}

function drawEnemy(scene: Scene, enemy: Enemy, effects: FoeEffects): void {
  const at = between(enemy, scene.alpha);
  const boss = enemy.rank === 'boss';
  const reach = enemy.radius * (boss ? 2.2 : (foeLook(enemy.type).sheet ?? 2));
  if (!isVisible(scene, at, reach)) return;
  if (isEntering(enemy)) {
    drawEntrance(scene, enemy, at);
    return;
  }
  if (enemy.marked > 0) drawMarked(scene, enemy, at);
  // '정숙'에 멈춘 적은 옅어지고 머리 위에 '…'가 뜬다.
  const hushed = isHushed(enemy, scene.state.time);
  if (hushed) scene.pen.globalAlpha = HUSHED_ALPHA;
  const ink = effects.flashes.has(enemy.id) ? COLOR.flash : COLOR.ink;
  const look = { ...at, radius: enemy.radius, angle: enemy.angle };
  const { time } = scene.state;
  const calm = scene.settings.reducedEffects;
  const worn = wornOf(effects, enemy.id, { boss, time, calm });
  if (worn?.rub) drawRubCrumbs(scene, at, enemy.radius, worn.rub);
  drawBody(scene, enemy.type, look, enemy.id, ink, enemy.memory.tilt, worn);
  drawStatus(scene, enemy, at);
  scene.pen.globalAlpha = 1;
  drawHabitTags(scene, enemy, at, effects.dabs);
  if (enemy.rank !== 'elite') return;
  drawEliteRing(scene, enemy, at);
  drawEliteBar(scene, enemy, at);
}

export function drawEnemies(scene: Scene, effects: FoeEffects): void {
  for (const enemy of scene.state.enemies) {
    if (enemy.pose === 'suck') drawSuction(scene, enemy, between(enemy, scene.alpha));
  }
  for (const enemy of scene.state.enemies) drawEnemy(scene, enemy, effects);
}
