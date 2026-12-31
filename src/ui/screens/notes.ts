/** 여러 화면이 함께 쓰는 문구: 저장 안 됨 · 하던 판 요약. */
import { clock } from '../dom.ts';
import type { SavedView, ScreenData } from '../view.ts';

export function unsaved({ persistent }: ScreenData): string[] {
  return persistent ? [] : ['저장할 수 없는 환경입니다. 창을 닫으면 기록이 사라집니다.'];
}

/** "12:34 · 서기 · Lv 23" */
export function runLabel({ time, character, level, tier }: SavedView): string {
  const coat = tier > 0 ? ` · 덧칠 ${tier}` : '';
  return `${clock(time)} · ${character} · Lv ${level}${coat}`;
}
