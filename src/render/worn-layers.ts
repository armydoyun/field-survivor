/** 적이 지금 몸에 입고 있는 것과, 그것을 맨 그림과 겹쳐 찍는 법. */
import { paintFinish } from './marker-coat.ts';
import { blankCanvas } from './pen-sprite.ts';
import { rubFinish } from './rub-coat.ts';
import type { Pen } from './sketch.ts';
import type { Finish, Slice } from './sprites.ts';
import { wearLook } from './wear-timing.ts';
import type { WearLook, Wears } from './wear-timing.ts';

/** 적 하나가 지금 입은 것 */
export interface Worn {
  boss: boolean;
  /** 형광펜 칠 */
  paint: WearLook | null;
  /** 지우개로 문지른 자국 */
  rub: WearLook | null;
}

/** 입은 것이 남는 곳(연출 상태) */
export interface WornEffects {
  paints: Wears;
  rubs: Wears;
}

/** 그 적이 지금 입은 것. 아무것도 없으면 null */
export function wornOf(
  { paints, rubs }: WornEffects,
  id: number,
  { boss, time, calm }: { boss: boolean; time: number; calm: boolean },
): Worn | null {
  const paint = wearLook(paints, id, time, calm);
  const rub = wearLook(rubs, id, time, calm);
  return paint || rub ? { boss, paint, rub } : null;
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

/** 긋는 동안에는 왼쪽은 칠한 그림, 오른쪽은 맨 그림이고, 옅어질 때는 맨 그림 위에 칠한 그림을 옅게 얹는다. */
function putPaint(
  pen: Pen,
  { alpha, wipe }: WearLook,
  boss: boolean,
  reach: number,
  put: Put,
): void {
  const finish = paintFinish(boss);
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

/** 입히는 그림의 크기(논리 px) */
export interface Fit {
  /** 그림이 가운데에서 좌우로 뻗는 폭 */
  reach: number;
  /** 적의 반지름 */
  radius: number;
  /** 그림 가운데에서 적 가운데까지의 높이 */
  centerY: number;
}

/** 두 손질을 한 장으로 합친 것. 아래(없으면 맨 그림) 위에 top을 얹는다. */
function stacked(lower: Finish | undefined, top: Finish): Finish {
  return {
    key: `${lower?.key ?? ''}&${top.key}`,
    apply(base, scale) {
      const under = lower ? lower.apply(base, scale) : base;
      const over = top.apply(base, scale);
      const pen = blankCanvas(base.width);
      if (!under || !over || !pen) return null;
      pen.drawImage(under, 0, 0);
      pen.drawImage(over, 0, 0);
      return pen.canvas;
    },
  };
}

/** 다 그어졌고 옅어지기 전 */
const isSettled = ({ alpha, wipe }: WearLook): boolean => alpha >= 1 && wipe >= 1;

/**
 * 맨 그림이나 칠한 그림을 찍고, 문지른 자국은 그 위에 얹는다.
 * 둘 다 그대로인 동안(대부분의 시간)에는 합친 한 장만 찍는다.
 */
export function putWorn(pen: Pen, worn: Worn | null, fit: Fit, put: Put): void {
  if (!worn) return put();
  const { boss, paint, rub } = worn;
  if (!rub) return paint ? putPaint(pen, paint, boss, fit.reach, put) : put();
  const rubbing = rubFinish(fit.radius, fit.centerY, boss);
  if (isSettled(rub) && (!paint || isSettled(paint))) {
    return put(stacked(paint ? paintFinish(boss) : undefined, rubbing));
  }
  if (paint) putPaint(pen, paint, boss, fit.reach, put);
  else put();
  if (rub.wipe < 1) put(rubbing, { to: edgeOf(fit.reach, rub.wipe) });
  else at(pen, rub.alpha, () => put(rubbing));
}
