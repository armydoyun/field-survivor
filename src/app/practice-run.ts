/** 연습장을 언제 저절로 열고, 끝낼 때를 어떻게 아는가. */
import { PRACTICE } from '../data/stages/practice.ts';
import type { GameState } from '../sim/types.ts';
import type { Profile } from './profile.ts';

/** 처음 켠 사람인가. 이미 고리를 닫아 본 기록이 있으면 아니다. */
export function needsPractice({ practiced, guides, records }: Profile): boolean {
  return !practiced && !guides.includes('loop') && records.time === 0;
}

/** 네 걸음을 마치고 작별 글도 다 보였다. */
export function practiceOver({ practice, time }: Readonly<GameState>): boolean {
  return practice?.step === 'done' && time - practice.since >= PRACTICE.farewell;
}
