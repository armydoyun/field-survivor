/** 펜 낙서의 결: 구운 그림의 선을 살짝 휘고, 진한 선에서 낱알을 뺀다. 구울 때 한 번만 한다. */

/** 큰 그림의 선이 휘는 폭(논리 px) */
const BEND = 0.8;
/** 이 반지름보다 작은 그림은 그만큼 덜 휜다. 작은 낙서가 뭉개지지 않는다. */
const FULL_RADIUS = 14;
/** 낱알 한 칸의 크기(논리 px) */
const SPECK = 0.75;
/** 고정 난수가 이 값을 넘는 칸이 종이에 덜 묻는다. */
const SPECK_FROM = 0.76;
const SPECK_FADE = 1.8;
/** 이 크기(논리 px)를 넘는 그림은 떨림이 느긋하고 낱알이 옅다. 보스의 넓은 먹칠이 별밤처럼 보이지 않는다. */
const CALM_SIZE = 55;

/** 작은 그림의 라인 보일에서 윤곽이 흔들리는 폭(논리 px) */
const BOIL = 0.3;
/** 반지름 1에 맞춘 물결의 촘촘함. 이 값이면 둥근 그림의 떨림이 서로 지워져 중심이 옮지 않는다(J1의 첫 0). */
const BOIL_WAVE = 3.83;

/** 라인 보일의 한 장: 결에 더해 윤곽을 장마다 다르게 흔든다. 크기와 중심은 그대로다. */
export interface Boil {
  frame: number;
  /** 그림이 실제로 차지하는 반지름(논리 px) */
  reach: number;
  /** 흔들리는 폭(논리 px). 없으면 전장의 작은 그림에 맞춘 값 */
  amp?: number;
}

export interface Rough {
  /** 논리 1px이 그림의 몇 픽셀인지 */
  scale: number;
  /** 휘는 폭(논리 px). 작으면 낱알도 옅다. */
  bend: number;
  boil?: Boil;
}

/** 반지름에 맞는 휘는 폭 */
export function bendOf(radius: number): number {
  return BEND * Math.min(1, radius / FULL_RADIUS);
}

/** 칸마다 정해진 난수(0 ~ 1) */
function speckAt(x: number, y: number): number {
  let hash = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

/** 물결 하나를 가로 · 세로로 나눠 미리 셈한 값. 픽셀마다 sin을 부르지 않는다. */
function wave(size: number, step: number, start: number): { sin: Float32Array; cos: Float32Array } {
  const [sin, cos] = [new Float32Array(size), new Float32Array(size)];
  for (let index = 0; index < size; index += 1) {
    const phase = (index - size / 2) * step + start;
    sin[index] = Math.sin(phase);
    cos[index] = Math.cos(phase);
  }
  return { sin, cos };
}

/** 이웃한 네 픽셀을 섞는다. 투명한 이웃의 검정이 배지 않게 불투명한 만큼만 섞는다. */
function blendInto(
  result: Uint8ClampedArray,
  to: number,
  source: Uint8ClampedArray,
  at: number,
  row: number,
  right: number,
  down: number,
): void {
  const a = source[at + 3] * (1 - right) * (1 - down);
  const b = source[at + 7] * right * (1 - down);
  const c = source[at + row + 3] * (1 - right) * down;
  const d = source[at + row + 7] * right * down;
  const alpha = a + b + c + d;
  if (alpha <= 0) return;
  for (let part = 0; part < 3; part += 1) {
    const upper = source[at + part] * a + source[at + 4 + part] * b;
    const lower = source[at + row + part] * c + source[at + row + 4 + part] * d;
    result[to + part] = (upper + lower) / alpha;
  }
  result[to + 3] = alpha;
}

/** 낮은 주파수의 떨림장 한 방향. 자리마다 -1 ~ 1 */
function bendField(size: number, pitch: number, seed: number): (x: number, y: number) => number {
  const [ax, ay] = [wave(size, 0.42 * pitch, seed), wave(size, 0.27 * pitch, 0)];
  const [bx, by] = [wave(size, -0.23 * pitch, seed * 2.1), wave(size, 0.51 * pitch, 0)];
  return (x, y) =>
    (ax.sin[x] * ay.cos[y] + ax.cos[x] * ay.sin[y]) * 0.55 +
    (bx.sin[x] * by.cos[y] + bx.cos[x] * by.sin[y]) * 0.45;
}

/** 라인 보일의 흔들림(픽셀). 가로는 세로 자리에, 세로는 가로 자리에 따라 물결친다. */
function boilShift(size: number, scale: number, boil: Boil | undefined): Float32Array {
  if (!boil) return new Float32Array(size);
  const step = BOIL_WAVE / (boil.reach * scale);
  const { sin } = wave(size, step, (boil.frame * Math.PI * 2) / 3);
  return sin.map((value) => value * (boil.amp ?? BOIL) * scale);
}

/** 낱알을 뺄 진한 잉크인가. 위험의 빨강과 옅은 색은 아니다. */
const isInk = (red: number, blue: number): boolean => red < 150 && blue >= red;

/**
 * 네모 그림(size × size 픽셀, RGBA)에 결을 입힌 새 픽셀.
 * 큰 보스에서는 수십만 번 도는 자리라, 빈 곳과 한 색인 곳을 먼저 걸러 셈을 줄인다.
 */
export function roughen(
  source: Uint8ClampedArray,
  size: number,
  { scale, bend, boil }: Rough,
): Uint8ClampedArray {
  const result = new Uint8ClampedArray(source.length);
  const from = new Uint32Array(source.buffer, source.byteOffset, size * size);
  const to = new Uint32Array(result.buffer);
  const calm = Math.min(1, (CALM_SIZE * scale) / size);
  const pitch = Math.sqrt(calm) / scale;
  const [fieldX, fieldY] = [bendField(size, pitch, 1.7), bendField(size, pitch, 5.3)];
  const shift = boilShift(size, scale, boil);
  const reach = bend * scale;
  const cell = 1 / (SPECK * scale);
  const fade = (SPECK_FADE * calm * bend) / BEND;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const fromX = x + fieldX(x, y) * reach + shift[y];
      const fromY = y + fieldY(x, y) * reach + shift[x];
      const left = Math.floor(fromX);
      const top = Math.floor(fromY);
      if (left < 0 || top < 0 || left > size - 2 || top > size - 2) continue;
      const at = top * size + left;
      const color = from[at];
      const here = y * size + x;
      if (color === from[at + 1] && color === from[at + size] && color === from[at + size + 1]) {
        if (color === 0) continue;
        to[here] = color;
      } else blendInto(result, here * 4, source, at * 4, size * 4, fromX - left, fromY - top);
      if (!isInk(result[here * 4], result[here * 4 + 2])) continue;
      const speck = speckAt(Math.floor(x * cell), Math.floor(y * cell));
      if (speck > SPECK_FROM) result[here * 4 + 3] *= 1 - (speck - SPECK_FROM) * fade;
    }
  }
  return result;
}

let readable: boolean | undefined;

/** 지문 방지를 켠 브라우저는 엉뚱한 픽셀을 돌려준다. 그때는 결 없이 그린다. */
export function canRead(): boolean {
  if (readable !== undefined) return readable;
  const brush = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!brush) return false;
  brush.fillStyle = '#204060';
  brush.fillRect(0, 0, 4, 4);
  const { data } = brush.getImageData(0, 0, 4, 4);
  readable = [32, 64, 96, 255].every((value, index) => Math.abs(data[index] - value) < 8);
  return readable;
}

/** 픽셀을 읽고 쓸 빈 네모 캔버스(size × size 픽셀)의 붓 */
export function blankCanvas(size: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** 다 그린 네모 캔버스에 결을 입힌다. 붓은 willReadFrequently로 얻은 것이어야 싸다. */
export function roughenCanvas(pen: CanvasRenderingContext2D, rough: Rough): void {
  const size = pen.canvas.width;
  if (rough.bend <= 0 || !canRead()) return;
  const image = pen.getImageData(0, 0, size, size);
  image.data.set(roughen(image.data, size, rough));
  pen.putImageData(image, 0, 0);
}
