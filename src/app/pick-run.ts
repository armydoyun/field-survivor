/** 캐릭터 선택 화면에서 고른 것: 지면 · 덧칠 단계는 기록에 남기고, 고른 카드는 화면에 있는 동안만 기억한다. */
import type { CharacterId, StageId } from '../data/schema.ts';
import type { Archive } from './archive.ts';
import { coatsOf } from './profile.ts';
import type { Profile } from './profile.ts';
import { allowedStage, allowedTier, openStages } from './unlocks.ts';

function pickTier(profile: Profile, character: CharacterId, stage: StageId, tier: number): void {
  const shown = allowedTier(profile, character, stage);
  // 끝에서 더 누르거나 이미 고른 것을 누르면 다른 캐릭터의 단계를 낮추지 않는다.
  if (tier === shown || tier !== allowedTier(profile, character, stage, tier)) return;
  coatsOf(profile, stage).tier = tier;
}

function pickStage(profile: Profile, stage: StageId): void {
  if (allowedStage(profile, stage) === stage) profile.stage = stage;
}

/** 열린 지면에서 한 칸 옆. 끝이면 그대로. 0은 다음 것으로 돌린다. */
function stageBeside(profile: Profile, stage: StageId, direction: -1 | 0 | 1): StageId {
  const open = openStages(profile);
  const index = open.findIndex(({ id }) => id === stage);
  const next = direction === 0 ? open[(index + 1) % open.length] : open[index + direction];
  return next?.id ?? stage;
}

export class Selection {
  private readonly archive: Archive;
  /** 고른 것과 관계없이 쓰는 지면(#debug) */
  private readonly fixed: StageId | null;
  private picked: CharacterId | null = null;

  constructor(archive: Archive, fixed: StageId | null) {
    this.archive = archive;
    this.fixed = fixed;
  }

  /** 고른 캐릭터. 고른 적이 없으면 마지막에 시작한 캐릭터다. 잠긴 것도 고를 수 있다. */
  get character(): CharacterId {
    return this.picked ?? this.archive.profile.character;
  }

  pickCharacter(character: CharacterId): void {
    this.picked = character;
  }

  /** 화면을 새로 열 때 */
  forgetCharacter(): void {
    this.picked = null;
  }

  /** 새 판의 지면 */
  get stage(): StageId {
    const { profile } = this.archive;
    return this.fixed ?? allowedStage(profile, profile.stage);
  }

  /** 열린 지면에서 한 칸. 0은 다음 것으로 */
  stageStep(direction: -1 | 0 | 1): void {
    this.setStage(stageBeside(this.archive.profile, this.stage, direction));
  }

  setStage(stage: StageId): void {
    this.archive.update((profile) => pickStage(profile, stage));
  }

  /** 캐릭터마다 열린 단계가 달라, 보이는 단계에서 한 칸 움직인 것을 기억한다. */
  tierStep(character: CharacterId, direction: -1 | 1): void {
    this.setTier(character, allowedTier(this.archive.profile, character, this.stage) + direction);
  }

  setTier(character: CharacterId, tier: number): void {
    this.archive.update((profile) => pickTier(profile, character, this.stage, tier));
  }
}
