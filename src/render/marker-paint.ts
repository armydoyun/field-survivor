/** 형광펜에 맞은 적이 지금 얼마나 칠해져 있나. 판의 시계로 세어, 멈춘 동안에는 그대로다. */

/** 한쪽부터 다 칠해지는 시간(초) */
export const PAINT_WIPE = 0.1;
/** 마지막으로 맞은 뒤 그대로인 시간. 피해 간격(0.3초)보다 길어 맞는 동안 옅어지지 않는다. */
export const PAINT_HOLD = 0.36;
/** 그 뒤에 옅어지는 시간 */
export const PAINT_FADE = 0.25;

/** 칠이 시작된 때와 마지막으로 맞은 때(판의 시계) */
export interface Paint {
  since: number;
  last: number;
}

/** 적 id → 칠 */
export type Paints = Map<number, Paint>;

/** 지금의 모습: 진하기와 한쪽부터 칠해진 비율(둘 다 0 ~ 1) */
export interface PaintLook {
  alpha: number;
  wipe: number;
}

const isGone = (paint: Paint, time: number): boolean =>
  time - paint.last >= PAINT_HOLD + PAINT_FADE;

/** 맞았다. 아직 남은 칠이 있으면 긋는 움직임을 다시 시작하지 않는다. */
export function addPaint(paints: Paints, id: number, time: number): void {
  const paint = paints.get(id);
  if (paint && !isGone(paint, time)) paint.last = time;
  else paints.set(id, { since: time, last: time });
}

export function prunePaints(paints: Paints, time: number): void {
  for (const [id, paint] of paints) if (isGone(paint, time)) paints.delete(id);
}

/** calm('이펙트 줄이기')이면 긋는 움직임 없이 바로 칠해진 모습이다. 칠이 없으면 null */
export function paintLook(paint: Paint, time: number, calm: boolean): PaintLook | null {
  if (isGone(paint, time)) return null;
  const fading = Math.max(0, time - paint.last - PAINT_HOLD);
  const wipe = calm ? 1 : Math.min(1, (time - paint.since) / PAINT_WIPE);
  return { alpha: 1 - fading / PAINT_FADE, wipe };
}
