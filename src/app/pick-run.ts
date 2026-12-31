/** 캐릭터 선택 화면에서 고른 것을 기록에 남긴다. 고를 수 없는 것이면 그대로 둔다. */
import type { CharacterId, StageId } from '../data/schema.ts';
import { coatsOf } from './profile.ts';
import type { Profile } from './profile.ts';
import { allowedStage, allowedTier, openStages } from './unlocks.ts';

export function pickTier(
  profile: Profile,
  character: CharacterId,
  stage: StageId,
  tier: number,
): void {
  const shown = allowedTier(profile, character, stage);
  // 끝에서 더 누르거나 이미 고른 것을 누르면 다른 캐릭터의 단계를 낮추지 않는다.
  if (tier === shown || tier !== allowedTier(profile, character, stage, tier)) return;
  coatsOf(profile, stage).tier = tier;
}

export function pickStage(profile: Profile, stage: StageId): void {
  if (allowedStage(profile, stage) === stage) profile.stage = stage;
}

/** 열린 지면에서 한 칸 옆. 끝이면 그대로. 0은 다음 것으로 돌린다. */
export function stageBeside(profile: Profile, stage: StageId, direction: -1 | 0 | 1): StageId {
  const open = openStages(profile);
  const index = open.findIndex(({ id }) => id === stage);
  const next = direction === 0 ? open[(index + 1) % open.length] : open[index + direction];
  return next?.id ?? stage;
}
