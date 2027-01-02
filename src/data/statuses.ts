/** 몸에 표시가 붙는 상태의 표: 붙는 자리. 자리마다 뜻이 하나다(docs/design/UPDATE-12.md). */
import type { FoeStatusId, MyStatusId } from './schema.ts';

/** feet: 발밑 · back: 몸 뒤 · surface: 몸 겉 · corner: 오른쪽 위 · head: 머리 위 */
export type StatusSlot = 'feet' | 'back' | 'surface' | 'corner' | 'head';

export const FOE_STATUSES: Record<FoeStatusId, { slot: StatusSlot }> = {
  slow: { slot: 'feet' },
  stun: { slot: 'surface' },
  check: { slot: 'corner' },
  hush: { slot: 'head' },
};

export const MY_STATUSES: Record<MyStatusId, { slot: StatusSlot }> = {
  fast: { slot: 'back' },
};

/** 닿아 있는 동안만인 느려짐이 벗어난 뒤 옅어지는 시간(초) */
export const SLOW_LINGER = 0.25;
