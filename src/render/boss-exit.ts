/** 보스의 퇴장: 지우개가 문질러 지우고 가루만 남는다. 그림일 뿐이다. */
import { BOSS_EXIT } from '../data/events.ts';
import type { FoeId, Mark } from '../sim/types.ts';
import { drawBanner } from './banner.ts';
import { boilFrame } from './boil.ts';
import { drawBody } from './enemies.ts';
import { stampCrumb } from './eraser-crumb.ts';
import { drawEraser } from './loop-eraser.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';

/** 문지르는 데 쓰는 몫, 글이 뜨는 때의 몫, 끝에서 사라지는 시간(초) */
const SCRUB = 0.7;
const SAY = 0.45;
const FADE = 0.25;
const CRUMBS = 34;
const WORDS = '다 지웠다!';

export interface Exit extends Mark {
  foe: FoeId;
  seed: number;
  age: number;
}

export function advanceExits(exits: Exit[], dt: number): Exit[] {
  for (const exit of exits) exit.age += dt;
  return exits.filter((exit) => exit.age < BOSS_EXIT.time);
}

function boxOf({ x, y, radius }: Exit) {
  const reach = radius * 1.5;
  return { points: [], left: x - reach, right: x + reach, top: y - reach, bottom: y + reach };
}

/** 지우개가 지나간 자리에 남는 지우개 똥. from은 왼쪽에서 지나간 비율 */
function drawCrumbs(scene: Scene, exit: Exit, passed: number): void {
  const { left, right } = boxOf(exit);
  const frame = boilFrame(scene);
  for (let index = 0; index < CRUMBS; index += 1) {
    const along = (index + 0.5) / CRUMBS;
    if (along > passed) continue;
    const seed = exit.seed + index * 3;
    const fall = Math.min(1, (passed - along) * 5);
    stampCrumb(scene.pen, scene.sprites, {
      x: left + (right - left) * along + jitter(seed) * exit.radius * 0.25,
      y: exit.y + jitter(seed + 1) * exit.radius * 0.85 + fall * 9,
      angle: jitter(seed + 2) * Math.PI,
      shape: index % 4,
      frame,
    });
  }
}

/** 아직 지우개가 지나가지 않은 쪽의 몸과, 그 지우개 */
function drawScrubbed(scene: Scene, exit: Exit, ratio: number): void {
  const { pen } = scene;
  if (ratio >= 1) return;
  const box = boxOf(exit);
  const edge = box.left + (box.right - box.left) * ratio;
  pen.save();
  pen.beginPath();
  pen.rect(edge, exit.y - exit.radius * 3, box.right + exit.radius * 2 - edge, exit.radius * 6);
  pen.clip();
  drawBody(scene, exit.foe, exit, exit.seed, COLOR.ink);
  pen.restore();
  if (ratio > 0) drawEraser(scene, { ...box, ink: scene.ink }, ratio);
}

export function drawBossExits(scene: Scene, exits: readonly Exit[]): void {
  const { pen } = scene;
  const calm = scene.settings.reducedEffects;
  for (const exit of exits) {
    const ratio = Math.min(1, exit.age / (BOSS_EXIT.time * SCRUB));
    const alpha = Math.min(1, (BOSS_EXIT.time - exit.age) / FADE);
    pen.save();
    pen.globalAlpha = alpha;
    if (calm) {
      drawCrumbs(scene, exit, 1);
      if (ratio < 1) {
        pen.globalAlpha = 1 - ratio;
        drawBody(scene, exit.foe, exit, exit.seed, COLOR.ink);
      }
    } else {
      drawCrumbs(scene, exit, ratio);
      drawScrubbed(scene, exit, ratio);
    }
    pen.restore();
  }
}

/** '다 지웠다!'는 다른 연출 위에 뜬다. */
export function drawExitWords(scene: Scene, exits: readonly Exit[]): void {
  for (const { x, y, radius, age } of exits) {
    const since = age - BOSS_EXIT.time * SAY;
    if (since < 0) continue;
    drawBanner(scene, {
      x,
      y: y - radius - 24,
      text: WORDS,
      drawn: scene.settings.reducedEffects ? 1 : Math.min(1, since / 0.15),
      alpha: Math.min(1, (BOSS_EXIT.time - age) / FADE),
    });
  }
}
