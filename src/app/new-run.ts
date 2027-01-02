/** 고른 지면 · 캐릭터 · 덧칠 단계와 기록으로 새 판을 만든다. */
import type { CharacterId, StageId } from '../data/schema.ts';
import { stageData } from '../data/stages/index.ts';
import { createRun } from '../sim/index.ts';
import type { GameState } from '../sim/types.ts';
import { allowedTier } from './unlocks.ts';
import { coatsOf } from './profile.ts';
import type { Profile } from './profile.ts';

/** 고른 것을 기억하고 그대로 새 판을 만든다. 아직 못 여는 단계는 열린 데까지 낮춘다. */
export function newRun(
  profile: Profile,
  characterId: CharacterId,
  stage: StageId,
  tier?: number,
): GameState {
  profile.character = characterId;
  // 공개 전의 지면은 마지막에 고른 지면으로 기억하지 않는다.
  if (!stageData(stage).hidden) profile.stage = stage;
  const coats = coatsOf(profile, stage);
  coats.tier = allowedTier(profile, characterId, stage, tier);
  return createRun({
    seed: Date.now() >>> 0,
    characterId,
    meta: { ...profile.upgrades },
    tier: coats.tier,
    stage,
    stamps: [...profile.stamps],
  });
}
