/** 선 색과 필요한 도장 수. */
import type { InkData } from './schema.ts';

/** 선 색(UPDATE-1.md 5절). 빨강(위험)과 초록(경험치)은 쓰지 않는다. 첫 색은 처음부터 쓴다. */
export const INKS: readonly InkData[] = [
  { id: 'blue', name: '파랑', color: '#2f6fed', stamps: 0 },
  { id: 'violet', name: '보라', color: '#7b5bd6', stamps: 4 },
  { id: 'teal', name: '청록', color: '#17899a', stamps: 8 },
  { id: 'brown', name: '갈색', color: '#8a5a33', stamps: 12 },
];
