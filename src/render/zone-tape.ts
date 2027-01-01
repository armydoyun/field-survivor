/** 테이프의 그림: 반투명한 누런 종이테이프, 손으로 뜯은 완만한 끝. 줄자(swing-tape.ts)와는 다른 것이다. */
import type { Branch, Point, Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, traceStroke, wobbledLine } from './pen-shapes.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stampTape } from './tape-sheets.ts';

/** 풀려 나오는 데 걸리는 시간과 사라지기 전에 옅어지는 시간 */
const LAY_TIME = 0.16;
const FADE = 0.25;
/** 뜯긴 끝이 들쭉날쭉한 폭(px)과 한 굴곡의 길이 */
const TEAR = 2.6;
const BITE = 9;
/** 잔주름 사이(px)와 한쪽 끝의 보풀 수 */
const WRINKLE = 11;
const FUZZ = 4;
/** 구워 두는 주름 · 뜯긴 끝의 가짓수 */
const KINDS = 3;
/** 테두리와 주름 그늘의 색. 테이프보다 짙은 누런 갈색이다. */
const EDGE = '#9f7a40';
const CREASE = '#8a6a36';

/** 뜯긴 끝: x 자리에서 위아래로 완만하게 굽이친다. */
function torn(x: number, half: number, seed: number): Point[] {
  const steps = Math.max(4, Math.round((half * 2) / 3));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const y = -half + (index / steps) * half * 2;
    const wave = Math.sin((y / BITE) * Math.PI + seed) + jitter(seed + index) * 0.25;
    return { x: x + wave * TEAR, y };
  });
}

/** 펜 획 하나를 지금 경로에 더한다. */
function stroke(pen: Pen, from: Point, to: Point, width: number, frame: number): void {
  traceStroke(pen, wobbledLine(from, to, frame, 0.6, 6), width);
}

/** 구겨진 종이테이프의 잔주름: 그늘 한 줄과 그 옆의 빛 한 줄 */
function wrinkles(pen: Pen, length: number, width: number, seed: number, frame: number): void {
  const base = pen.globalAlpha;
  const half = width / 2;
  for (const [color, alpha, off] of [
    [CREASE, 0.2, 0],
    [COLOR.paperBright, 0.45, 2.2],
  ] as const) {
    pen.globalAlpha = base * alpha;
    pen.fillStyle = grain(pen, color, 0.3);
    pen.beginPath();
    for (let index = 0, x = 6; x < length - 3; index += 1, x += WRINKLE) {
      const lean = off + jitter(seed + index * 3.7) * 2;
      const top = -half + 1 + Math.max(0, jitter(seed + index)) * width * 0.35;
      const bottom = half - 1 - Math.max(0, jitter(seed + index * 2 + 9)) * width * 0.35;
      stroke(pen, { x: x + lean, y: top }, { x: x + lean - 3, y: bottom }, 1.1, frame);
    }
    pen.fill();
  }
  pen.globalAlpha = base;
}

/** 테두리: 긴 두 변을 끊어 가며 덧그은 펜 선, 뜯긴 끝과 그 보풀 */
function rim(pen: Pen, length: number, width: number, seed: number, frame: number): void {
  const half = width / 2;
  pen.fillStyle = grain(pen, EDGE, 0.28);
  pen.beginPath();
  for (const side of [-half, half]) {
    stroke(pen, { x: -1, y: side }, { x: length * 0.64, y: side + 0.3 }, 1.5, frame + side);
    stroke(
      pen,
      { x: length * 0.52, y: side - 0.7 },
      { x: length + 1, y: side },
      1.2,
      frame + side + 1,
    );
  }
  traceStroke(pen, torn(length, half, seed + 2.3), 1.3);
  traceStroke(pen, torn(0, half, seed), 1.3);
  for (const [end, outward] of [
    [0, -1],
    [length, 1],
  ] as const) {
    for (let index = 0; index < FUZZ; index += 1) {
      const y = -half + ((index + 0.5) / FUZZ) * width;
      const x = end + jitter(seed + index + end) * 2;
      const tip = x + outward * (2 + 1.6 * Math.abs(jitter(index + end)));
      stroke(pen, { x, y }, { x: tip, y: y + jitter(index + 5) * 2 }, 0.9, frame);
    }
  }
  pen.fill();
}

/** 아랫면: 결이 있는 옅은 누런 몸, 잔주름, 테두리 */
function body(pen: Pen, length: number, width: number, seed: number, frame: number): void {
  const half = width / 2;
  const edge = (y: number, from: number, to: number): Point[] =>
    wobbledLine({ x: from, y }, { x: to, y }, frame + seed, 0.7);
  const base = pen.globalAlpha;
  pen.beginPath();
  tracePolygon(pen, [
    ...edge(-half, 0, length),
    ...torn(length, half, seed + 2.3),
    ...edge(half, length, 0),
    ...torn(0, half, seed).toReversed(),
  ]);
  pen.globalAlpha = base * 0.6;
  pen.fillStyle = grain(pen, COLOR.tape, 0.42);
  pen.fill();
  pen.globalAlpha = base;
  wrinkles(pen, length, width, seed, frame);
  pen.globalAlpha = base * 0.95;
  rim(pen, length, width, seed, frame);
  pen.globalAlpha = base;
}

/** 테이프 위의 결: 빛 한 줄. 양면테이프는 가운데의 흰 점선, 박스 테이프는 결 두 줄. 모두 펜 획이다. */
function sheen(pen: Pen, length: number, width: number, evolution: Branch | null): void {
  const base = pen.globalAlpha;
  pen.globalAlpha = base * 0.95;
  pen.fillStyle = grain(pen, COLOR.paperBright, 0.35);
  pen.beginPath();
  const high = -width * 0.25;
  stroke(
    pen,
    { x: length * 0.08, y: high },
    { x: length * 0.46, y: high - width * 0.02 },
    Math.max(2, width * 0.1),
    1,
  );
  stroke(
    pen,
    { x: length * 0.53, y: high + 0.5 },
    { x: length * 0.63, y: high + 1 },
    Math.max(1.4, width * 0.07),
    2,
  );
  if (evolution === 'A') {
    const y = width * 0.08;
    for (let index = 0, x = 6; x < length - 10; index += 1, x += 13) {
      stroke(
        pen,
        { x, y: y + jitter(index) },
        { x: x + 7.5, y: y + jitter(index + 4) },
        3.2,
        index,
      );
    }
  }
  pen.fill();
  if (evolution === 'B') {
    pen.fillStyle = grain(pen, EDGE, 0.3);
    pen.beginPath();
    for (const y of [-width * 0.06, width * 0.22]) {
      stroke(pen, { x: 7, y }, { x: length * 0.7, y: y + 0.6 }, 2, 3);
      stroke(pen, { x: length * 0.62, y: y - 0.7 }, { x: length - 7, y }, 1.6, 4);
    }
    pen.fill();
  }
  pen.globalAlpha = base;
}

/** 바닥에 붙은 테이프. 모든 것의 아래에 깔린다. */
export function drawTapeStrip(scene: Scene, zone: Zone, evolution: Branch | null): void {
  const { pen } = scene;
  const { shape } = zone;
  if (shape.type !== 'band') return;
  const at = between(zone, scene.alpha);
  if (!isVisible(scene, at, shape.length + shape.width)) return;
  const calm = scene.settings.reducedEffects;
  const age = zone.lifeTotal - zone.life;
  const laid = calm ? 1 : Math.min(1, age / LAY_TIME + 0.2);
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(shape.angle);
  pen.globalAlpha = Math.min(1, zone.life / FADE);
  const frame = boilFrame(scene, zone.id);
  const paint = (brush: Pen, length: number, seed: number) => {
    body(brush, length, shape.width, seed, frame);
    sheen(brush, length, shape.width, evolution);
  };
  if (laid < 1) paint(pen, shape.length * laid, zone.id);
  else {
    // 다 붙은 뒤에는 모양이 같아 구운 것을 찍는다. 주름과 뜯긴 끝은 몇 가지를 돌려 쓴다.
    const seed = zone.id % KINDS;
    stampTape(pen, {
      key: `${evolution}:${seed}:${frame}`,
      length: shape.length,
      width: shape.width,
      scale: scene.sprites.scale,
      paint: (brush) => paint(brush, shape.length, seed),
    });
  }
  pen.restore();
  pen.globalAlpha = 1;
}
