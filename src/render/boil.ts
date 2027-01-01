/** 라인 보일의 박자: 조금씩 다른 그림 몇 장 가운데 지금 보일 한 장. */
import type { Scene } from './scene.ts';

const FRAMES = 3;
const FRAMES_PER_SECOND = 5;
/** 개체 번호 하나마다 박자가 어긋나는 정도(장). 한꺼번에 바뀌지 않는다. */
const OFFSET = 0.37;

/** seed는 개체 번호. '이펙트 줄이기'면 첫 장에서 멈춘다. */
export function boilFrame({ clock, settings }: Scene, seed = 0): number {
  if (settings.reducedEffects) return 0;
  return Math.floor(clock * FRAMES_PER_SECOND + seed * OFFSET) % FRAMES;
}
