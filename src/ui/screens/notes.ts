/** 여러 화면이 함께 쓰는 문구: 저장 안 됨 · 하던 판 요약 · 덧칠 조건. */
import { TIERS, tierRules } from '../../data/tiers.ts';
import { clock } from '../dom.ts';
import type { SavedView, ScreenData } from '../view.ts';

export function unsaved({ persistent }: ScreenData): string[] {
  return persistent ? [] : ['저장할 수 없는 환경입니다. 창을 닫으면 기록이 사라집니다.'];
}

/** "12:34 · 모눈 · 서기 · Lv 23" */
export function runLabel({ time, stage, character, level, tier }: SavedView): string {
  const coat = tier > 0 ? ` · 덧칠 ${tier}` : '';
  return `${clock(time)} · ${stage} · ${character} · Lv ${level}${coat}`;
}

/** 그 단계까지 쌓인 조건을 한 줄로. 0단계는 빈 글 */
export function coatText(tier: number): string {
  if (tier <= 0) return '';
  const conditions = TIERS.slice(0, tier).map((item) => item.text);
  return [...conditions, `골드 +${Math.round(tierRules(tier).gold * 100)}%`].join(' · ');
}
