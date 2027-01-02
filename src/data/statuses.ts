/** 몸에 표시가 붙는 상태의 표: 붙는 자리. 자리마다 뜻이 하나다(docs/design/UPDATE-12.md). */
import type { FoeStatusId } from './schema.ts';

/** surface: 몸 겉 · corner: 오른쪽 위 · head: 머리 위 */
export type StatusSlot = 'surface' | 'corner' | 'head';

export const FOE_STATUSES: Record<FoeStatusId, { slot: StatusSlot }> = {
  stun: { slot: 'surface' },
  check: { slot: 'corner' },
  hush: { slot: 'head' },
};
