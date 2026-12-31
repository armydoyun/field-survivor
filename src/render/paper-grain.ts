/** 종이의 결: 옅은 섬유. 전장의 바탕과 화면의 면이 함께 쓴다. 이어 붙여도 이음매가 없다. */
import { TURN, jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 무늬가 되풀이되는 크기(px) */
export const GRAIN_TILE = 400;
/** 한 장에 든 섬유의 수 */
const FIBERS = 520;
/** 무늬의 끝에 걸친 것이 넘어가는 폭(px) */
const REACH = 10;
const DARK = '#8a7a55';
const LIGHT = '#ffffff';
/** 화면의 면에 까는 그림의 배율. 큰 창에서도 흐리지 않다. */
const URL_SCALE = 2;

/** 끝에 걸친 것은 반대쪽에도 그려 이어 붙인 자리에서 끊기지 않게 한다. */
function scatter(pen: Pen, seed: number, paint: () => void): void {
  const [x, y] = [0, 1].map((side) => ((jitter(seed + side) + 1) / 2) * GRAIN_TILE);
  for (const left of [x - GRAIN_TILE, x, x + GRAIN_TILE]) {
    for (const top of [y - GRAIN_TILE, y, y + GRAIN_TILE]) {
      const inside = (at: number) => at > -REACH && at < GRAIN_TILE + REACH;
      if (!inside(left) || !inside(top)) continue;
      pen.save();
      pen.translate(left, top);
      paint();
      pen.restore();
    }
  }
}

/** 짧고 살짝 굽은 섬유. 넷에 하나는 빛을 받아 희다. */
function paintFiber(pen: Pen, seed: number, index: number): void {
  const light = index % 4 === 3;
  const reach = 2.6 + 2.2 * jitter(seed) ** 2 + 1.4 * jitter(seed + 1);
  pen.rotate((jitter(seed + 2) * TURN) / 2);
  pen.globalAlpha = (light ? 0.45 : 0.12) + (light ? 0.2 : 0.06) * jitter(seed + 3);
  pen.strokeStyle = light ? LIGHT : DARK;
  pen.lineWidth = 0.9;
  pen.beginPath();
  pen.moveTo(-reach, 0);
  pen.quadraticCurveTo(0, jitter(seed + 4) * 3, reach, 0);
  pen.stroke();
}

/** (0, 0)부터 GRAIN_TILE 한 장에 결을 입힌다. */
export function paintGrain(pen: Pen): void {
  pen.save();
  pen.lineCap = 'round';
  for (let index = 0; index < FIBERS; index += 1) {
    const seed = index * 7.31;
    scatter(pen, seed, () => paintFiber(pen, seed + 2, index));
  }
  pen.restore();
}

/** CSS의 background-image에 쓰는 주소. 크기는 GRAIN_TILE로 맞춘다. */
export function grainUrl(): string {
  const canvas = document.createElement('canvas');
  canvas.width = GRAIN_TILE * URL_SCALE;
  canvas.height = canvas.width;
  const pen = canvas.getContext('2d');
  if (!pen) return '';
  pen.scale(URL_SCALE, URL_SCALE);
  paintGrain(pen);
  return canvas.toDataURL();
}
