/** 손가락 · 펜의 조이스틱: 댄 자리에 생기고, 가운데에서 손가락 쪽이 방향이 된다. 손가락이 멀어지면 따라온다. */
import type { Input, Point } from '../sim/types.ts';
import { still } from './press.ts';

/** 원의 반지름과 멈춰 있는 가운데(실제 화면 px). 화면을 줄여도 손가락에는 같은 크기다. */
export const STICK = { radius: 50, dead: 10 } as const;

/** 창의 좌표(px) */
export interface Stick {
  center: Point;
  finger: Point;
  /** 가운데를 벗어난 적이 있는가. 없으면 톡 친 것일 수 있다. */
  pushed: boolean;
}

export function placeStick(at: Point): Stick {
  return { center: { ...at }, finger: { ...at }, pushed: false };
}

function reach({ center, finger }: Stick): { x: number; y: number; length: number } {
  const [x, y] = [finger.x - center.x, finger.y - center.y];
  return { x, y, length: Math.hypot(x, y) };
}

/** 원 밖까지 밀면 손가락이 테두리에 오도록 가운데가 따라간다. */
export function pushStick(stick: Stick, at: Point): void {
  stick.finger = { ...at };
  const { x, y, length } = reach(stick);
  if (length > STICK.dead) stick.pushed = true;
  if (length <= STICK.radius) return;
  const left = STICK.radius / length;
  stick.center = { x: at.x - x * left, y: at.y - y * left };
}

export function stickInput(stick: Stick): Input {
  const { x, y, length } = reach(stick);
  return length > STICK.dead ? { x, y } : still();
}
