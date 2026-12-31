/** 캐릭터 선택 화면에서 고른 것을 기록에 남긴다. 고를 수 없는 것이면 그대로 둔다. */
import type { CharacterId } from '../data/schema.ts';
import { allowedTier } from './unlocks.ts';
import type { Profile } from './profile.ts';

export function pickTier(profile: Profile, character: CharacterId, tier: number): void {
  const shown = allowedTier(profile, character, profile.tier);
  // 끝에서 더 누르거나 이미 고른 것을 누르면 다른 캐릭터의 단계를 낮추지 않는다.
  if (tier !== shown && tier === allowedTier(profile, character, tier)) profile.tier = tier;
}
