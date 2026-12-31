/** 두 번 톡 치기를 알아본다. 자리는 창의 좌표(px), 시간은 ms다. */
import type { Point } from '../sim/types.ts';

/** hold: 톡 친 것으로 볼 가장 긴 누름, pause: 앞의 것을 뗀 뒤 다시 댈 때까지, reach: 두 자리의 거리 */
export const DOUBLE_TAP = { hold: 250, pause: 300, reach: 40 } as const;

/** 대었다 뗀 것 하나 */
export interface Touch {
  at: Point;
  down: number;
  up: number;
  /** 밀었는가 */
  pushed: boolean;
}

export interface DoubleTap {
  /** 뗄 때마다 부른다. 두 번째 톡이면 true. 세 번째는 새로 센다. */
  lift(touch: Touch): boolean;
  forget(): void;
}

export function createDoubleTap(): DoubleTap {
  let first: Touch | null = null;
  return {
    lift(touch) {
      const before = first;
      first = null;
      if (touch.pushed || touch.up - touch.down >= DOUBLE_TAP.hold) return false;
      const paired =
        before !== null &&
        touch.down - before.up <= DOUBLE_TAP.pause &&
        Math.hypot(touch.at.x - before.at.x, touch.at.y - before.at.y) <= DOUBLE_TAP.reach;
      if (!paired) first = touch;
      return paired;
    },
    forget() {
      first = null;
    },
  };
}
