/** 누른 것 하나의 모양. 무엇으로 눌렀는지에 따라 만드는 곳이 다르다. */
import type { GameState, Input, Point } from '../sim/types.ts';
import type { Stick } from './joystick.ts';

export interface Press {
  /** 화면에 보일 조이스틱. 마우스에는 없다. */
  readonly stick?: Readonly<Stick>;
  /** 누른 채 끌었다. at은 창의 좌표(px) */
  drag(at: Point, run: Readonly<GameState>): void;
  /** 이번 틱의 방향 */
  read(run: Readonly<GameState>): Input;
  /** 뗐다. 걸어갈 자리(세계 좌표)를 정한 것이면 돌려준다. */
  lift(run: Readonly<GameState>): Point | null;
}

export const still = (): Input => ({ x: 0, y: 0 });
