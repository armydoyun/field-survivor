/** 적이 지금 몸에 입고 있는 것과, 그것을 맨 그림과 겹쳐 찍는 법. */
import { paintFinish } from './marker-coat.ts';
import type { Pen } from './sketch.ts';
import type { Finish, Slice } from './sprites.ts';
import { wearLook } from './wear-timing.ts';
import type { WearLook, Wears } from './wear-timing.ts';

/** 적 하나가 지금 입은 것 */
export interface Worn {
  boss: boolean;
  paint: WearLook;
}

/** 입은 것이 남는 곳(연출 상태) */
export interface WornEffects {
  paints: Wears;
}

/** 그 적이 지금 입은 것. 아무것도 없으면 null */
export function wornOf(
  { paints }: WornEffects,
  id: number,
  { boss, time, calm }: { boss: boolean; time: number; calm: boolean },
): Worn | null {
  const paint = wearLook(paints, id, time, calm);
  return paint ? { boss, paint } : null;
}

/** 그림 한 장을 찍는 함수. finish가 없으면 맨 그림이고, slice가 있으면 그 토막만이다. */
export type Put = (finish?: Finish, slice?: Slice) => void;

/** 긋는 중의 경계. 가운데에서 잰 가로 자리(논리 px) */
const edgeOf = (reach: number, wipe: number): number => reach * (wipe * 2 - 1);

function at(pen: Pen, alpha: number, draw: () => void): void {
  const before = pen.globalAlpha;
  pen.globalAlpha = before * alpha;
  draw();
  pen.globalAlpha = before;
}

/**
 * 긋는 동안에는 왼쪽은 칠한 그림, 오른쪽은 맨 그림이고, 옅어질 때는 맨 그림 위에 칠한 그림을 옅게 얹는다.
 * reach: 그 그림이 가운데에서 좌우로 뻗는 폭(논리 px)
 */
export function putWorn(pen: Pen, worn: Worn | null, reach: number, put: Put): void {
  if (!worn) return put();
  const { alpha, wipe } = worn.paint;
  const finish = paintFinish(worn.boss);
  if (wipe < 1) {
    const edge = edgeOf(reach, wipe);
    put(undefined, { from: edge });
    put(finish, { to: edge });
    return;
  }
  if (alpha >= 1) return put(finish);
  put();
  at(pen, alpha, () => put(finish));
}
