/** 구운 적 그림을 형광펜으로 칠한 그림으로 바꾼다. */
import { blankCanvas, canRead } from './pen-sprite.ts';
import type { Finish } from './sprites.ts';

/** 밝기에 따라 노랑이 이만큼(0)부터 제 색(255)까지 밝아진다. */
const SHADE = 0.9;
/** 이 밝기부터 칠이 먹고, 이만큼 더 밝으면 다 먹는다. 어두운 잉크 선은 그대로다. */
const DARK = 70;
const RAMP = 110;
/** 빨강(위험)이 다른 색보다 이만큼 넘게 세면 덜 칠하고, 더 세면 칠하지 않는다. */
const RED_FROM = 30;
const RED_SPAN = 60;
/** 몸 둘레의 노란 테: 폭(논리 px), 색, 겹쳐 찍는 방향의 수 */
const RIM = 3;
const RIM_COLOR = [255, 214, 40] as const;
const RIM_TURNS = 12;

/** 칠의 색과 섞는 양, 테의 진하기 */
interface Tone {
  yellow: readonly [number, number, number];
  fill: number;
  rim: number;
}

/**
 * 보스는 면이 넓어 옅게 칠한다. 덜 섞으면 회색 몸이 겨자색이 되므로, 섞는 양은 두고 노랑을 옅게 한다.
 */
const TONES = {
  foe: { yellow: [255, 224, 66], fill: 0.95, rim: 0.85 },
  boss: { yellow: [255, 235, 135], fill: 0.9, rim: 0.7 },
} as const satisfies Record<string, Tone>;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** RGBA 픽셀에 형광펜을 입힌다. 투명도는 그대로다. */
export function paintPixels(data: Uint8ClampedArray, { yellow, fill }: Tone = TONES.foe): void {
  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3] === 0) continue;
    const [red, green, blue] = [data[at], data[at + 1], data[at + 2]];
    const lum = 0.3 * red + 0.6 * green + 0.1 * blue;
    const danger = clamp((red - Math.max(green, blue) - RED_FROM) / RED_SPAN);
    const mix = fill * clamp((lum - DARK) / RAMP) * (1 - danger);
    if (mix === 0) continue;
    const shade = SHADE + ((1 - SHADE) * lum) / 255;
    data[at] = red + (yellow[0] * shade - red) * mix;
    data[at + 1] = green + (yellow[1] * shade - green) * mix;
    data[at + 2] = blue + (yellow[2] * shade - blue) * mix;
  }
}

/** 몸을 조금씩 밀어 겹쳐 찍은 그림자를 노랗게 물들이면 둘레의 테가 된다. */
function rimmed(body: HTMLCanvasElement, width: number, alpha: number): HTMLCanvasElement | null {
  const pen = blankCanvas(body.width);
  if (!pen) return null;
  for (let turn = 0; turn < RIM_TURNS; turn += 1) {
    const angle = (turn / RIM_TURNS) * Math.PI * 2;
    pen.drawImage(body, Math.cos(angle) * width, Math.sin(angle) * width);
  }
  pen.globalCompositeOperation = 'source-in';
  pen.fillStyle = `rgb(${RIM_COLOR.join(' ')} / ${alpha})`;
  pen.fillRect(0, 0, body.width, body.width);
  pen.globalCompositeOperation = 'source-over';
  pen.drawImage(body, 0, 0);
  return pen.canvas;
}

/** 구운 그림 한 장 → 칠한 그림 한 장. 픽셀을 못 읽는 브라우저에서는 테만 두른다. */
function coat(key: string, tone: Tone): Finish {
  return {
    key,
    apply(base, scale) {
      const body = blankCanvas(base.width);
      if (!body) return null;
      body.drawImage(base, 0, 0);
      if (canRead()) {
        const image = body.getImageData(0, 0, base.width, base.width);
        paintPixels(image.data, tone);
        body.putImageData(image, 0, 0);
      }
      return rimmed(body.canvas, RIM * scale, tone.rim);
    },
  };
}

const FOE_COAT = coat('paint', TONES.foe);
const BOSS_COAT = coat('paint-boss', TONES.boss);

export const paintFinish = (boss: boolean): Finish => (boss ? BOSS_COAT : FOE_COAT);
