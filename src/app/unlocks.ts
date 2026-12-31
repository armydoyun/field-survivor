/** 무엇이 풀렸는가: 캐릭터 · 덧칠 단계 · 선 색. */
import { CHARACTERS } from '../data/characters.ts';
import { INKS } from '../data/inks.ts';
import type { CharacterData, CharacterId, InkData } from '../data/schema.ts';
import { TIERS } from '../data/tiers.ts';
import type { Profile } from './profile.ts';

export function isUnlocked(profile: Profile, character: CharacterData): boolean {
  return !character.unlockedBy || profile.bosses.includes(character.unlockedBy);
}

export function lockedCharacters(profile: Profile): CharacterData[] {
  return CHARACTERS.filter((item) => !isUnlocked(profile, item));
}

/** 이 캐릭터로 고를 수 있는 가장 높은 덧칠 단계. 이기면 다음 단계가 열린다. */
export function maxTier(profile: Profile, character: CharacterId): number {
  const won = profile.tiers[character];
  return won === undefined ? 0 : Math.min(TIERS.length, won + 1);
}

export function allowedTier(profile: Profile, character: CharacterId, tier: number): number {
  return Math.min(maxTier(profile, character), Math.max(0, Math.floor(tier)));
}

export function unlockedInks(profile: Profile): InkData[] {
  return INKS.filter((ink) => ink.stamps <= profile.stamps.length);
}
