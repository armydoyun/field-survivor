/**
 * 지면 사건 '맞춤법'의 낱말 쌍(UPDATE-11.md 5절). 표준국어대사전에서 wrong은 틀린 표기이고 right만 맞는 것만 둔다.
 * 틀린 쪽이 다른 뜻의 바른 낱말이기도 하면(금새 · 배게) 넣지 않는다.
 */

export interface SpellingPair {
  readonly wrong: string;
  readonly right: string;
}

export const SPELLING_PAIRS: readonly SpellingPair[] = [
  { wrong: '되요', right: '돼요' },
  { wrong: '몇일', right: '며칠' },
  { wrong: '않 해', right: '안 해' },
  { wrong: '웬지', right: '왠지' },
  { wrong: '오랫만', right: '오랜만' },
  { wrong: '설레임', right: '설렘' },
  { wrong: '역활', right: '역할' },
  { wrong: '어의없다', right: '어이없다' },
  { wrong: '희안하다', right: '희한하다' },
  { wrong: '깨끗히', right: '깨끗이' },
  { wrong: '어떻해', right: '어떡해' },
  { wrong: '뵈요', right: '봬요' },
];
