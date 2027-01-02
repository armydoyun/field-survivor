/** 무엇이 풀렸는가: 캐릭터 · 지면 · 덧칠 단계 · 선 색. */
import { CHARACTERS } from '../data/characters.ts';
import { INKS } from '../data/inks.ts';
import type {
  CharacterData,
  CharacterId,
  InkData,
  StageData,
  StageId,
  StageNeeds,
} from '../data/schema.ts';
import { PUBLIC_STAGES, STAGES } from '../data/stages/index.ts';
import { TIERS } from '../data/tiers.ts';
import { coatsOf } from './profile.ts';
import type { Profile } from './profile.ts';

export function isUnlocked(profile: Profile, { unlock }: CharacterData): boolean {
  if (!unlock) return true;
  if ('boss' in unlock) return profile.bosses.includes(unlock.boss);
  return profile.stamps.includes(unlock.stamp);
}

export function lockedCharacters(profile: Profile): CharacterData[] {
  return CHARACTERS.filter((item) => !isUnlocked(profile, item));
}

export function openStages(profile: Profile): StageData[] {
  return PUBLIC_STAGES.filter(({ needs }) => !needs || isMet(profile, needs));
}

function isMet(profile: Profile, needs: StageNeeds): boolean {
  if ('wins' in needs) return profile.records.wins >= needs.wins;
  // 지면마다의 승리는 그 지면의 덧칠 기록에 남는다. 예전 저장에도 있다.
  // coatsOf는 없는 칸을 만들므로, 묻기만 할 때는 쓰지 않는다.
  const coats = needs.won === STAGES[0].id ? profile : profile.stages[needs.won];
  return Object.keys(coats?.tiers ?? {}).length > 0;
}

/** 잠긴 지면이면 1지면으로 */
export function allowedStage(profile: Profile, stage: StageId): StageId {
  return openStages(profile).some(({ id }) => id === stage) ? stage : STAGES[0].id;
}

/** 그 지면에서 이 캐릭터로 고를 수 있는 가장 높은 덧칠 단계. 이기면 다음 단계가 열린다. */
export function maxTier(profile: Profile, character: CharacterId, stage: StageId): number {
  const won = coatsOf(profile, stage).tiers[character];
  return won === undefined ? 0 : Math.min(TIERS.length, won + 1);
}

/** tier를 고를 수 있는 데까지 낮춘다. 적지 않으면 그 지면에서 마지막에 고른 단계 */
export function allowedTier(
  profile: Profile,
  character: CharacterId,
  stage: StageId,
  tier = coatsOf(profile, stage).tier,
): number {
  return Math.min(maxTier(profile, character, stage), Math.max(0, Math.floor(tier)));
}

export function unlockedInks(profile: Profile): InkData[] {
  return INKS.filter((ink) => ink.stamps <= profile.stamps.length);
}
