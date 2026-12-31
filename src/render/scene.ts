/** 그리는 동안 들고 다니는 것(Scene)과 자리 계산. */
import { VIEW } from '../data/rules.ts';
import type { Settings } from '../data/settings.ts';
import type { GameState, Point } from '../sim/types.ts';
import type { Ink } from './ink.ts';
import type { Pen } from './sketch.ts';
import type { SpriteCache } from './sprites.ts';

/** 한 장면을 그리는 동안 함께 들고 다니는 것 */
export interface Scene {
  pen: Pen;
  sprites: SpriteCache;
  state: Readonly<GameState>;
  settings: Readonly<Settings>;
  /** 직전 틱과 지금 틱 사이의 위치(0 ~ 1) */
  alpha: number;
  /** 화면 연출용 시계(초). 규칙의 시간과 다르다. */
  clock: number;
  /** 내 선의 색 */
  ink: Ink;
  /** 화면 가운데에 오는 세계 좌표 */
  camera: Point;
}

/** 틱 사이를 메운 자리 */
export function between(body: Point & { px: number; py: number }, alpha: number): Point {
  return { x: body.px + (body.x - body.px) * alpha, y: body.py + (body.y - body.py) * alpha };
}

export function isVisible(scene: Scene, point: Point, reach: number): boolean {
  return (
    Math.abs(point.x - scene.camera.x) < VIEW.width / 2 + reach &&
    Math.abs(point.y - scene.camera.y) < VIEW.height / 2 + reach
  );
}
