/** 원고지의 최종 보스 '빨간 펜'의 그림: 비스듬한 빨간 만년필. 걸리면 펜촉에 뚜껑이 씌워지고 눈을 감는다. */
import type { FoePainter } from './enemy-art.ts';
import { COLOR } from './palette.ts';
import { disc, jitter, line } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 펜촉이 가리키는 쪽(왼쪽 아래) */
const TILT = Math.atan2(0.78, -0.62);
/** 몸통 반너비, 금테와 뚜껑 끝의 색 */
const HALF = 0.34;
const GOLD = '#e9d29a';

/** 축을 따라 from에서 to까지의 둥근 토막. 장마다 모서리가 조금 흔들린다. */
function barrel(
  pen: Pen,
  radius: number,
  [from, to, half, corner]: readonly [number, number, number, number],
  seed: number,
): void {
  const wobble = (index: number) => jitter(seed + index) * radius * 0.018;
  pen.beginPath();
  pen.roundRect(
    from * radius + wobble(1),
    -half * radius + wobble(2),
    (to - from) * radius + wobble(3),
    half * 2 * radius + wobble(4),
    corner * radius,
  );
  pen.fill();
  pen.stroke();
}

/** 꽁무니 · 몸통 · 금테 두 줄 */
function body(pen: Pen, radius: number, frame: number): void {
  pen.fillStyle = COLOR.danger;
  barrel(pen, radius, [-1.4, -0.75, HALF, 0.3], frame * 11);
  barrel(pen, radius, [-0.85, 0.4, HALF + 0.01, 0.08], frame * 13);
  pen.fillStyle = GOLD;
  for (const at of [-0.9, 0.3]) {
    barrel(pen, radius, [at, at + 0.15, HALF + 0.05, 0.05], frame * 17 + at);
  }
}

/** 목과 큰 은색 펜촉: 가운데 구멍과 갈라진 틈 */
function nib(pen: Pen, radius: number, frame: number): void {
  const at = (x: number, y: number) =>
    [x * radius + jitter(frame * 7 + x * 5 + y) * 0.9, y * radius] as const;
  pen.fillStyle = COLOR.dangerDark;
  barrel(pen, radius, [0.45, 0.72, 0.23, 0.04], frame * 19);
  pen.fillStyle = COLOR.steel;
  pen.beginPath();
  pen.moveTo(...at(0.72, -0.27));
  pen.quadraticCurveTo(...at(1.05, -0.34), ...at(1.45, 0));
  pen.quadraticCurveTo(...at(1.05, 0.34), ...at(0.72, 0.27));
  pen.closePath();
  pen.fill();
  pen.stroke();
  pen.lineWidth = 2;
  line(pen, radius, 0, radius * 1.38, 0);
  pen.fillStyle = pen.strokeStyle;
  disc(pen, radius * 0.98, 0, radius * 0.07);
  pen.fill();
}

/** 펜촉에 씌운 뚜껑: 입구의 금테와 걸이 */
function cap(pen: Pen, radius: number, frame: number): void {
  pen.fillStyle = COLOR.dangerDark;
  barrel(pen, radius, [0.48, 1.52, HALF + 0.08, 0.18], frame * 23);
  pen.fillStyle = GOLD;
  barrel(pen, radius, [0.45, 0.6, HALF + 0.1, 0.05], frame * 29);
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(radius * 0.52, radius * (HALF + 0.1));
  pen.quadraticCurveTo(radius * 0.8, radius * 0.75, radius * 1.2, radius * 0.6);
  pen.stroke();
}

/** 축 위의 자리(화면의 방향). 눈과 눈썹은 몸을 따라 놓되 기울이지 않는다. */
const along = (radius: number, at: number) =>
  [Math.cos(TILT) * at * radius, Math.sin(TILT) * at * radius] as const;

/** 화난 눈. 눈썹은 안쪽이 낮다. */
function glare(pen: Pen, radius: number, ink: string): void {
  for (const [at, brow] of [
    [-0.52, [-0.25, 0.08, -0.13, -0.27]],
    [-0.08, [-0.27, 0.03, 0.03, -0.24]],
  ] as const) {
    const [x, y] = along(radius, at);
    pen.fillStyle = COLOR.paperBright;
    pen.lineWidth = 2.2;
    disc(pen, x, y, radius * 0.15);
    pen.fill();
    pen.stroke();
    pen.fillStyle = ink;
    disc(pen, x, y + radius * 0.025, radius * 0.07);
    pen.fill();
    pen.lineWidth = 3.4;
    const [fromX, fromY, toX, toY] = brow.map((value) => value * radius);
    line(pen, x + fromX, y + fromY, x + toX, y + toY);
  }
}

function closed(pen: Pen, radius: number): void {
  pen.lineWidth = 3.4;
  for (const at of [-0.55, -0.1]) {
    const [x, y] = along(radius, at);
    pen.beginPath();
    pen.arc(x, y - radius * 0.06, radius * 0.15, Math.PI * 0.15, Math.PI * 0.85);
    pen.stroke();
  }
}

function penOf(capped: boolean): FoePainter {
  return (pen, radius, frame, ink) => {
    pen.strokeStyle = ink;
    pen.lineWidth = 3.4;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.save();
    pen.rotate(TILT);
    body(pen, radius, frame);
    if (capped) cap(pen, radius, frame);
    else nib(pen, radius, frame);
    pen.restore();
    pen.strokeStyle = ink;
    if (capped) closed(pen, radius);
    else glare(pen, radius, ink);
  };
}

export const redpen = penOf(false);
export const cappedRedpen = penOf(true);
