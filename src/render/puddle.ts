/** 쏟아진 잉크 웅덩이: 가장자리로 번져 진해진 젖은 잉크. 피해 범위의 테두리는 hazards.ts가 따로 긋는다. */
import type { Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { TURN, disc, jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/** 일렁이는 그림의 수와 1초에 바뀌는 횟수 */
const FRAMES = 3;
const FRAMES_PER_SECOND = 3;

/** 둘레를 도는 울퉁불퉁한 선. 큰 굽이에 잔 번짐이 얹힌다. 밖으로 나가면 피해 범위를 잘못 알린다. */
function shore(pen: Pen, radius: number, depth: number, seed: number): void {
  const steps = 72;
  for (let index = 0; index <= steps; index += 1) {
    const angle = (index / steps) * TURN;
    const sway =
      0.5 * Math.sin(angle * 5 + seed) +
      0.3 * Math.sin(angle * 11 + seed * 1.7) +
      0.2 * jitter((index % steps) + seed);
    const reach = radius * (1 - depth * (0.5 + 0.5 * sway));
    const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    if (index === 0) pen.moveTo(x, y);
    else pen.lineTo(x, y);
  }
  pen.closePath();
}

export function paintPuddle(pen: Pen, radius: number, frame: number): void {
  const seed = 4 + frame * 0.35;
  const fillShore = (inner: readonly [number, number] | null, alpha: number) => {
    pen.globalAlpha = alpha;
    pen.beginPath();
    shore(pen, radius - 0.5, 0.05, seed);
    if (inner) shore(pen, radius * inner[0], inner[1], seed * 1.3 + 2);
    pen.fill('evenodd');
  };
  pen.fillStyle = COLOR.danger;
  fillShore(null, 0.68);
  // 마르며 가장자리로 밀려난 잉크: 안으로 갈수록 옅어지는 띠 세 겹
  fillShore([0.92, 0.12], 0.28);
  fillShore([0.96, 0.06], 0.4);
  fillShore([0.83, 0.2], 0.14);
  // 젖어서 빛나는 자리
  pen.globalAlpha = 0.35;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = Math.max(2, radius * 0.05);
  pen.beginPath();
  pen.arc(0, 0, radius * 0.7, Math.PI * 1.1, Math.PI * 1.42);
  pen.stroke();
}

export function drawPuddle(scene: Scene, at: Point, radius: number, seed: number): void {
  const { pen, sprites } = scene;
  const frame = Math.floor(scene.clock * FRAMES_PER_SECOND + seed) % FRAMES;
  const size = Math.round(radius);
  pen.save();
  pen.translate(at.x, at.y);
  pen.globalAlpha = 0.6;
  stamp(pen, sprites, {
    key: `puddle:${size}:${frame}`,
    size: size * 2 + 4,
    paint: (brush) => paintPuddle(brush, size, frame),
  });
  pen.fillStyle = COLOR.dangerDark;
  pen.globalAlpha = 0.45;
  for (let bubble = 0; bubble < 4; bubble += 1) {
    const phase = (scene.clock * 0.8 + bubble * 0.27 + seed * 0.11) % 1;
    const x = jitter(seed + bubble) * radius * 0.6;
    const y = jitter(seed + bubble + 9) * radius * 0.6;
    disc(pen, x, y, 2 + phase * radius * 0.08);
    pen.fill();
  }
  pen.restore();
}
