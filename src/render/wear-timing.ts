/** 맞은 적의 몸에 남는 것(형광펜 칠 · 지우개로 문지른 자국)이 지금 얼마나 남아 있나. 판의 시계로 세어, 멈춘 동안에는 그대로다. */

import { ERASER } from '../data/weapon-rules.ts';

/** 한쪽부터 다 입혀지는 시간(초) */
export const WEAR_WIPE = 0.1;
/** 그대로인 시간이 지난 뒤 옅어지는 시간 */
export const WEAR_FADE = 0.25;
/** 형광펜 칠이 마지막으로 맞은 뒤 그대로인 시간. 피해 간격(0.3초)보다 길어 맞는 동안 옅어지지 않는다. */
export const PAINT_HOLD = 0.36;
/** 문지른 자국의 것. 지우개의 가장 긴 피해 간격(가루)보다 길다. */
export const RUB_HOLD = ERASER.dustTick + 0.06;

/** 입혀지기 시작한 때와 마지막으로 맞은 때(판의 시계) */
export interface Wear {
  since: number;
  last: number;
}

/** 한 가지 자국: 그대로인 시간과, 적 id → 자국 */
export interface Wears {
  hold: number;
  byId: Map<number, Wear>;
}

/** 지금의 모습: 진하기와 한쪽부터 입혀진 비율(둘 다 0 ~ 1) */
export interface WearLook {
  alpha: number;
  wipe: number;
}

export const createWears = (hold: number): Wears => ({ hold, byId: new Map() });

const isGone = (wear: Wear, time: number, hold: number): boolean =>
  time - wear.last >= hold + WEAR_FADE;

/** 맞았다. 아직 남아 있으면 긋는 움직임을 다시 시작하지 않는다. */
export function addWear({ hold, byId }: Wears, id: number, time: number): void {
  const wear = byId.get(id);
  if (wear && !isGone(wear, time, hold)) wear.last = time;
  else byId.set(id, { since: time, last: time });
}

export function pruneWears({ hold, byId }: Wears, time: number): void {
  for (const [id, wear] of byId) if (isGone(wear, time, hold)) byId.delete(id);
}

/** calm('이펙트 줄이기')이면 긋는 움직임 없이 바로 입은 모습이다. 남은 것이 없으면 null */
export function wearLook(
  { hold, byId }: Wears,
  id: number,
  time: number,
  calm: boolean,
): WearLook | null {
  const wear = byId.get(id);
  if (!wear || isGone(wear, time, hold)) return null;
  const fading = Math.max(0, time - wear.last - hold);
  const wipe = calm ? 1 : Math.min(1, (time - wear.since) / WEAR_WIPE);
  return { alpha: 1 - fading / WEAR_FADE, wipe };
}
