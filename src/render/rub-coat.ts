/** 무기 지우개에 문질리는 적: 구운 그림 위에 얹는 종이색 줄 세 개와 발밑의 가루. */
import { paintCrumb } from './eraser-crumb.ts';
import { COLOR } from './palette.ts';
import { blankCanvas, canRead } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import type { Finish } from './sprites.ts';
import { blit } from './sprites.ts';
import type { Point } from '../sim/types.ts';
import type { WearLook } from './wear-timing.ts';

/** 줄이 기운 각(rad). 오른쪽 아래로 내려간다. */
const SLANT = 0.62;
/** 적 가운데에서 잰 줄의 자리와 반 굵기(반지름의 배수). 굵기는 조금씩 다르다. */
const STRIPES = [
  [-0.6, 0.17],
  [0.02, 0.22],
  [0.62, 0.14],
] as const;
const THINNEST = 1.2;
/** 가장자리가 낱알지는 폭과 낱알 한 칸(논리 px) */
const GRIT = 2.2;
const SPECK = 0.9;
/** 지우는 양. 속칠은 많이, 잉크 선과 몸의 가장자리는 적게 지워 윤곽이 남는다. 보스는 옅게. */
const TONES = {
  foe: { fill: 0.85, line: 0.35 },
  boss: { fill: 0.42, line: 0.2 },
} as const;
/** 이보다 어두우면 잉크이고, 이만큼 더 밝으면 온전히 속칠이다. */
const DARK = 70;
const RAMP = 110;
const INK_BELOW = 110;
/** 둘레의 이 거리(논리 px)까지 모두 어두우면 선이 아니라 먹칠한 속이다. */
const SOLID = 2.5;
const AROUND = [
  [1, 0],
  [0.7, 0.7],
  [0, 1],
  [-0.7, 0.7],
  [-1, 0],
  [-0.7, -0.7],
  [0, -1],
  [0.7, -0.7],
] as const;
/** 빨강(위험)은 지우지 않는다. */
const RED_FROM = 30;
const RED_SPAN = 60;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const lumAt = (data: Uint8ClampedArray, at: number): number =>
  0.3 * data[at] + 0.6 * data[at + 1] + 0.1 * data[at + 2];

/** 칸마다 정해진 난수(0 ~ 1). 장이 바뀌어도 낱알은 제자리다. */
function speckAt(x: number, y: number): number {
  let hash = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

/** (x, y): 적 가운데에서 잰 자리(논리 px). 그 자리가 줄에 덮인 정도 */
function stripeAt(x: number, y: number, radius: number): number {
  const along = x * Math.cos(SLANT) + y * Math.sin(SLANT);
  const across = y * Math.cos(SLANT) - x * Math.sin(SLANT);
  const grit = (speckAt(Math.floor(x / SPECK), Math.floor(y / SPECK)) - 0.5) * GRIT;
  let covered = 0;
  for (const [index, [offset, half]] of STRIPES.entries()) {
    const middle = offset * radius + Math.sin(along * 0.35 + index * 2) * 0.6;
    const inside = Math.max(THINNEST, half * radius) - Math.abs(across - middle);
    covered = Math.max(covered, clamp(inside + 0.5 + grit));
  }
  return covered;
}

/** 둘레까지 빈틈없이 어두운 자리인가 */
function isSolid(data: Uint8ClampedArray, size: number, x: number, y: number, reach: number) {
  return AROUND.every(([dx, dy]) => {
    const [nx, ny] = [Math.round(x + dx * reach), Math.round(y + dy * reach)];
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) return false;
    const at = (ny * size + nx) * 4;
    return data[at + 3] > 200 && lumAt(data, at) < INK_BELOW;
  });
}

/** 그림이 놓인 자리: 한 변의 픽셀, 논리 1px의 픽셀, 적 가운데(픽셀), 적 반지름(논리 px) */
export interface Rubbed {
  size: number;
  scale: number;
  centerX: number;
  centerY: number;
  radius: number;
  boss: boolean;
}

/** 그림(RGBA) 위에 얹을 종이색 덧칠. 투명한 만큼이 덜 지워진 만큼이다. */
export function rubPixels(source: Uint8ClampedArray, body: Rubbed): Uint8ClampedArray {
  const { size, scale, centerX, centerY, radius } = body;
  const tone = body.boss ? TONES.boss : TONES.foe;
  const paper = [1, 3, 5].map((at) => parseInt(COLOR.paper.slice(at, at + 2), 16));
  const result = new Uint8ClampedArray(source.length);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const at = (y * size + x) * 4;
      if (source[at + 3] === 0) continue;
      const covered = stripeAt((x - centerX) / scale, (y - centerY) / scale, radius);
      if (covered === 0) continue;
      const lum = lumAt(source, at);
      const solid = lum < INK_BELOW && isSolid(source, size, x, y, SOLID * scale);
      const light = solid ? 1 : clamp((lum - DARK) / RAMP);
      const red = source[at] - Math.max(source[at + 1], source[at + 2]);
      const strength = tone.line + (tone.fill - tone.line) * light;
      result.set(paper, at);
      result[at + 3] =
        source[at + 3] * covered * strength * (1 - clamp((red - RED_FROM) / RED_SPAN));
    }
  }
  return result;
}

/**
 * 구운 그림 → 그 위에 얹을 덧칠. centerY는 그림 가운데에서 적 가운데까지(논리 px).
 * 픽셀을 못 읽는 브라우저에서는 빈 그림이라 가루만 보인다.
 */
export function rubFinish(radius: number, centerY: number, boss: boolean): Finish {
  return {
    key: boss ? 'rub-boss' : 'rub',
    apply(base, scale) {
      const size = base.width;
      const pen = blankCanvas(size);
      if (!pen) return null;
      if (canRead()) {
        pen.drawImage(base, 0, 0);
        const image = pen.getImageData(0, 0, size, size);
        const middle = size / 2;
        const where = { size, scale, centerX: middle, centerY: middle + centerY * scale };
        image.data.set(rubPixels(image.data, { ...where, radius, boss }));
        pen.putImageData(image, 0, 0);
      }
      return pen.canvas;
    },
  };
}

/** 발밑의 가루: [가로, 세로(반지름의 배수), 기운 각, 모양] */
const CRUMBS = [
  [-0.85, -0.1, 0.4, 1],
  [0.1, 0.2, -0.5, 3],
  [0.9, 0, 0.9, 0],
] as const;
/** 가루 무더기의 가운데가 적 가운데에서 내려간 높이(반지름의 배수) */
const FOOT = 1.05;

/** 문지르는 적의 발밑에 가루 몇 조각. 몸보다 먼저 그린다. */
export function drawRubCrumbs(scene: Scene, at: Point, radius: number, rub: WearLook): void {
  if (rub.wipe < 0.5) return;
  const grow = Math.min(2, Math.max(1, radius / 18));
  const { pen } = scene;
  const before = pen.globalAlpha;
  pen.globalAlpha = before * rub.alpha;
  const foot = { x: at.x, y: at.y + radius * FOOT };
  blit(pen, scene.sprites, foot, {
    key: `rubbed:${radius}`,
    size: radius * 2 + 18 * grow,
    paint(brush) {
      for (const [x, y, angle, shape] of CRUMBS) {
        brush.save();
        brush.translate(x * radius, y * radius);
        brush.rotate(angle);
        brush.scale(grow * 0.75, grow * 0.75);
        paintCrumb(brush, shape, 0);
        brush.restore();
      }
    },
  });
  pen.globalAlpha = before;
}
