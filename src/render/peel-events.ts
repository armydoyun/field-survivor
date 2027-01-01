/** 박스 테이프가 떼어질 때의 연출: 띠를 따라 종이 부스러기가 가볍게 인다. */
import type { GameEvent } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import { COLOR } from './palette.ts';
import { burstCalm } from './particles.ts';

/** 부스러기를 일으키는 자리의 간격(px) */
const STEP = 40;

export function addPeel(
  fx: Effects,
  event: Extract<GameEvent, { type: 'peel' }>,
  calm: boolean,
): void {
  const { x, y, angle, length } = event;
  for (let at = STEP / 2; at < length; at += STEP) {
    const spot = { x: x + Math.cos(angle) * at, y: y + Math.sin(angle) * at };
    burstCalm(fx.particles, spot, { count: 3, speed: 55, color: COLOR.tape, shape: 'dash' }, calm);
  }
}
