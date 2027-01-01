/** 내 선에 덧입는 것: 형광펜 완성형 '굵은 마커'의 띠와 도구 '풀'의 끈끈한 자국. */
import type { Point } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { spacedSpots, tracePolygon } from './pen-shapes.ts';
import { ripple } from './pen-stroke.ts';
import type { Spot } from './pen-stroke.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';

// 흔들림은 자리(x, y)로 정한다. 꼬리가 잘려 나가도 남은 자국이 움직이지 않는다.

/** 길 옆으로 reach만큼 비킨 가장자리 */
function beside(spots: readonly Spot[], reach: (spot: Spot) => number): Point[] {
  return spots.map((spot) => {
    const off = reach(spot);
    return { x: spot.x + spot.nx * off, y: spot.y + spot.ny * off };
  });
}

/** 가장자리 한 줄. 흔들림은 점에 이미 있어 가벼운 선으로 긋는다. */
function edgeLine(pen: Pen, points: readonly Point[], width: number): void {
  pen.lineWidth = width;
  pen.beginPath();
  for (const { x, y } of points) pen.lineTo(x, y);
  pen.stroke();
}

/** 마른 줄: 띠 안에서 드문드문 가늘게 비는 자리. 지금 경로에 더해 짝홀 칠로 뚫는다. */
function dryLines(pen: Pen, spots: readonly Spot[]): void {
  for (const side of [-4.5, 0.5, 5]) {
    let run: Point[] = [];
    const close = () => {
      if (run.length > 2) {
        tracePolygon(pen, [
          ...run,
          ...run.map(({ x, y }) => ({ x: x + 0.4, y: y + 1.1 })).reverse(),
        ]);
      }
      run = [];
    };
    for (const spot of spots) {
      if (ripple(spot.x, spot.y, 0.045, side) < 0.25) close();
      else run.push({ x: spot.x + spot.nx * side, y: spot.y + spot.ny * side });
    }
    close();
  }
}

/** 납작한 촉으로 칠한 띠: 진한 가장자리와 마른 줄 */
export function drawMarkerGlow(scene: Scene, points: readonly Point[]): void {
  const marker = scene.state.weapons.find((slot) => slot.id === 'marker');
  if (marker?.evolution !== 'A') return;
  const spots = spacedSpots(points, 7);
  if (spots.length < 2) return;
  const { pen } = scene;
  const edge = (side: number) =>
    beside(spots, ({ x, y }) => side * 9 + ripple(x, y, 0.2, side) * 0.9);
  const [left, right] = [edge(1), edge(-1)];
  pen.beginPath();
  tracePolygon(pen, [...left, ...right.toReversed()]);
  dryLines(pen, spots);
  pen.globalAlpha = 0.6;
  // 넓은 면에는 결 무늬를 쓰지 않는다(비싸다). 마른 줄이 결을 대신한다.
  pen.fillStyle = COLOR.highlight;
  pen.fill('evenodd');
  pen.globalAlpha = 0.85;
  pen.strokeStyle = pen.fillStyle;
  edgeLine(pen, left, 2);
  edgeLine(pen, right, 1.6);
  pen.globalAlpha = 1;
}

/** 방울: 길의 드문 자리에 옆으로 튄 점 */
function drops(pen: Pen, spots: readonly Spot[]): void {
  spots.forEach(({ x, y, nx, ny }, index) => {
    if (index % 2 !== 0 || ripple(x, y, 0.31, 5) < 0.45) return;
    const reach = ripple(y, x, 0.17, 8) * 11;
    const radius = 1.2 + Math.abs(ripple(x, y, 0.23, 3)) * 1.4;
    const [cx, cy] = [x + nx * reach, y + ny * reach];
    pen.moveTo(cx + radius, cy);
    pen.arc(cx, cy, radius, 0, Math.PI * 2);
  });
}

/** 끈끈하게 번진 풀 자국: 울퉁불퉁한 두 가장자리와 방울. 닿은 적이 느려진다는 표시다. */
export function drawGlue(scene: Scene, points: readonly Point[]): void {
  if (scene.state.mods.inkSlow >= 0) return;
  const spots = spacedSpots(points, 6);
  if (spots.length < 2) return;
  const { pen } = scene;
  const edge = (side: number) =>
    beside(spots, ({ x, y }) => side * (6.4 + ripple(x, y, 0.14, side * 2) * 2.4));
  const [left, right] = [edge(1), edge(-1)];
  pen.beginPath();
  tracePolygon(pen, [...left, ...right.toReversed()]);
  pen.globalAlpha = 0.3;
  pen.fillStyle = scene.ink.soft;
  pen.fill();
  pen.globalAlpha = 0.8;
  pen.strokeStyle = pen.fillStyle;
  edgeLine(pen, left, 1.4);
  edgeLine(pen, right, 1.1);
  pen.beginPath();
  drops(pen, spots);
  pen.fill();
  pen.globalAlpha = 1;
}
