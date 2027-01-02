/** 이번 판의 낙서: 지나온 길 · 지운 고리 · 보스를 잡은 자리를 그림 한 장으로. 움직이지 않는 그림이다. */
import type { PaperId } from '../data/schema.ts';
import type { Settings } from '../data/settings.ts';
import { stageData } from '../data/stages/index.ts';
import { loopPoints } from '../sim/index.ts';
import type { GameState, Point } from '../sim/types.ts';
import { inkOf } from './ink.ts';
import { COLOR, penFont } from './palette.ts';
import { GRAIN_TILE } from './paper-grain.ts';
import { paintManuscript } from './paper-manuscript.ts';
import { tracePolygon, traceRing, traceStroke, wobbledLine } from './pen-shapes.ts';
import type { Pen } from './sketch.ts';

export const DOODLE_SIZE = { width: 1240, height: 1000 } as const;
const MARGIN = 80;
/** 아래 글 줄이 차지하는 높이 */
const CAPTION = 100;
/** 짧은 판이 지나치게 커지지 않게 하는 배율의 상한 */
const MAX_SCALE = 2.5;
/** 길의 모서리를 둥글리는 거리(그림의 px)와 그 토막 수 */
const ROUND = 12;
const SMOOTH = 5;
/** 긴 획을 한 번에 칠하는 점의 수 */
const CHUNK = 40;

type Fit = (point: Point) => Point;

const pairs = (list: readonly number[]): Point[] =>
  Array.from({ length: list.length / 2 }, (_, index) => ({
    x: list[index * 2],
    y: list[index * 2 + 1],
  }));

/** 모든 점이 가운데에 꼭 맞게 들어가는 변환 */
function fitting(points: readonly Point[]): Fit {
  const [xs, ys] = [points.map((point) => point.x), points.map((point) => point.y)];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const { width, height } = DOODLE_SIZE;
  const inner = { width: width - MARGIN * 2, height: height - MARGIN * 2 - CAPTION };
  const scale = Math.min(
    MAX_SCALE,
    inner.width / Math.max(1, right - left),
    inner.height / Math.max(1, bottom - top),
  );
  return ({ x, y }) => ({
    x: width / 2 + (x - (left + right) / 2) * scale,
    y: MARGIN + inner.height / 2 + (y - (top + bottom) / 2) * scale,
  });
}

/** 토막은 곧게 두고 꺾이는 자리만 둥글린다. 지나온 길에서 ROUND의 절반 넘게 벗어나지 않는다. */
function smooth(points: readonly Point[]): Point[] {
  if (points.length < 3) return [...points];
  const result: Point[] = [points[0]];
  for (let index = 1; index < points.length - 1; index += 1) {
    const [before, corner, after] = [points[index - 1], points[index], points[index + 1]];
    const toward = (to: Point) => {
      const length = Math.hypot(to.x - corner.x, to.y - corner.y);
      const ratio = length > 0 ? Math.min(ROUND, length / 2) / length : 0;
      return { x: corner.x + (to.x - corner.x) * ratio, y: corner.y + (to.y - corner.y) * ratio };
    };
    const [enter, leave] = [toward(before), toward(after)];
    for (let step = 0; step <= SMOOTH; step += 1) {
      const t = step / SMOOTH;
      const blend = (key: 'x' | 'y') =>
        (1 - t) * (1 - t) * enter[key] + 2 * (1 - t) * t * corner[key] + t * t * leave[key];
      result.push({ x: blend('x'), y: blend('y') });
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

/** 손으로 그은 긴 선. 토막마다 칠해 겹친 자리가 비지 않는다. */
function penLine(pen: Pen, points: readonly Point[], width: number): void {
  const wavy = points.slice(1).flatMap((to, index) => wobbledLine(points[index], to, 0).slice(1));
  const all = [points[0], ...wavy];
  for (let from = 0; from < all.length - 1; from += CHUNK) {
    pen.beginPath();
    traceStroke(pen, all.slice(from, from + CHUNK + 2), width);
    pen.fill();
  }
}

/** 종이: 옅은 모눈. 오선지는 다섯 줄씩, 원고지는 판의 바탕과 같은 칸 */
function paper(pen: Pen, id: PaperId): void {
  const { width, height } = DOODLE_SIZE;
  pen.fillStyle = COLOR.paper;
  pen.fillRect(0, 0, width, height);
  if (id === 'manuscript') {
    for (let x = 0; x < width; x += GRAIN_TILE) {
      for (let y = 0; y < height; y += GRAIN_TILE) {
        pen.save();
        pen.translate(x, y);
        paintManuscript(pen);
        pen.restore();
      }
    }
    return;
  }
  const staff = id === 'staff';
  pen.fillStyle = COLOR.grid;
  for (let y = 40; y < height; y += staff ? 110 : 40) {
    for (let line = 0; line < (staff ? 5 : 1); line += 1) {
      pen.fillRect(0, y + line * 12, width, 1.5);
    }
  }
  if (staff) return;
  for (let x = 40; x < width; x += 40) pen.fillRect(x, 0, 1.5, height);
}

function loops(pen: Pen, state: Readonly<GameState>, fit: Fit, color: string): void {
  for (const packed of state.doodle.loops) {
    const ring = loopPoints(packed).map(fit);
    pen.beginPath();
    tracePolygon(pen, ring);
    pen.fillStyle = color;
    // 같은 자리를 수십 번 지워도 까맣게 뭉치지 않게 옅게 칠한다.
    pen.globalAlpha = 0.05;
    pen.fill();
    pen.globalAlpha = 0.55;
    penLine(pen, [...ring, ring[0]], 2);
  }
  pen.globalAlpha = 1;
}

/** 보스를 잡은 자리: 두 겹 동그라미 */
function bossSpot(pen: Pen, at: Point): void {
  pen.save();
  pen.translate(at.x, at.y);
  pen.fillStyle = COLOR.paperBright;
  pen.beginPath();
  pen.arc(0, 0, 17, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  traceRing(pen, 17, { dash: 0, gap: 0, width: 3.5, frame: 0 });
  traceRing(pen, 8, { dash: 0, gap: 0, width: 3, frame: 1 });
  pen.fill();
  pen.restore();
}

function start(pen: Pen, at: Point): void {
  pen.save();
  pen.translate(at.x, at.y);
  pen.fillStyle = COLOR.paperBright;
  pen.beginPath();
  pen.arc(0, 0, 14, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = COLOR.ink;
  pen.beginPath();
  traceRing(pen, 14, { dash: 0, gap: 0, width: 4.5, frame: 2 });
  pen.fill();
  pen.restore();
}

/** 끝: 졌으면 ✕, 이겼으면 별 */
function end(pen: Pen, at: Point, won: boolean, color: string): void {
  pen.save();
  pen.translate(at.x, at.y);
  if (won) {
    const star = Array.from({ length: 10 }, (_, index) => {
      const angle = (index / 10) * Math.PI * 2 - Math.PI / 2;
      const reach = index % 2 === 0 ? 30 : 14;
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
    });
    pen.fillStyle = COLOR.highlight;
    pen.beginPath();
    tracePolygon(pen, star);
    pen.fill();
    pen.fillStyle = color;
    penLine(pen, [...star, star[0]], 4);
  } else {
    pen.fillStyle = COLOR.ink;
    for (const side of [1, -1]) {
      pen.beginPath();
      traceStroke(pen, wobbledLine({ x: -14, y: -14 * side }, { x: 14, y: 14 * side }, 0), 6);
      pen.fill();
    }
  }
  pen.restore();
}

export function drawDoodle(
  state: Readonly<GameState>,
  caption: string,
  settings: Readonly<Settings>,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = DOODLE_SIZE.width;
  canvas.height = DOODLE_SIZE.height;
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  const ink = inkOf(settings.ink);
  paper(pen, stageData(state.config.stage).paper);
  const here = { x: state.player.x, y: state.player.y };
  const walked = [...pairs(state.doodle.path), here];
  const spots = pairs(state.doodle.bosses);
  const fit = fitting([...walked, ...spots, ...state.doodle.loops.flatMap(loopPoints)]);
  loops(pen, state, fit, ink.main);
  pen.fillStyle = COLOR.ink;
  pen.globalAlpha = 0.7;
  const road = smooth(walked.map(fit));
  if (road.length > 1) penLine(pen, road, 2.6);
  pen.globalAlpha = 1;
  for (const spot of spots) bossSpot(pen, fit(spot));
  start(pen, fit(walked[0]));
  end(pen, fit(here), state.status === 'won', ink.main);
  pen.fillStyle = COLOR.ink;
  pen.font = `700 34px ${penFont(0)}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(caption, canvas.width / 2, canvas.height - CAPTION / 2 - 10, canvas.width - 40);
  return canvas;
}
