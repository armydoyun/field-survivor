/** 판 밖에 남는 것: 골드, 영구 강화, 잡아 본 보스, 최고 기록, 도장, 설정. 화면도 저장 장치도 모른다. */
import { BOSSES } from '../data/bosses.ts';
import { CHARACTERS } from '../data/characters.ts';
import { META } from '../data/meta.ts';
import { INKS } from '../data/inks.ts';
import type {
  BossId,
  CharacterData,
  CharacterId,
  GuideId,
  InkData,
  MetaData,
  MetaId,
  StampId,
} from '../data/schema.ts';
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import type { Settings } from '../data/settings.ts';
import { STAMP_GOLD, STAMPS } from '../data/stamps.ts';
import { TIERS } from '../data/tiers.ts';
import { amount, object } from './loose.ts';
import type { Loose } from './loose.ts';

export interface Records {
  /** 가장 오래 버틴 시간(초) */
  time: number;
  kills: number;
  loopBest: number;
  wins: number;
}

export interface Profile {
  gold: number;
  upgrades: Partial<Record<MetaId, number>>;
  /** 한 번이라도 잡은 보스. 캐릭터 해금의 근거 */
  bosses: BossId[];
  records: Records;
  settings: Settings;
  /** 마지막으로 고른 캐릭터 */
  character: CharacterId;
  /** 마지막으로 고른 덧칠 단계. 쓸 때는 allowedTier로 한 번 더 거른다. */
  tier: number;
  /** 캐릭터마다 이긴 가장 높은 덧칠 단계. 없으면 아직 못 이겼다(0은 덧칠 없이 이긴 것). */
  tiers: Partial<Record<CharacterId, number>>;
  /** 찍은 도장. 찍은 순서대로 */
  stamps: StampId[];
  /** 이미 본 첫 판 안내 */
  guides: GuideId[];
  /** 골드를 이미 준 판의 id. 최근 것만 남긴다. 두 탭에서 같은 판의 골드를 두 번 주지 않게 한다. */
  settled: string[];
}

/**
 * 저장 모양의 판 번호. 다르면 통째로 초기화되므로, 올리려면 옮기는 코드를 함께 쓴다.
 * 1.1의 새 칸은 더하기만 했으므로 1.0의 저장과 같은 번호다.
 */
export const VERSION = 1;

const GUIDES: readonly GuideId[] = ['loop', 'choice', 'chest'];
/** 기억해 두는 끝난 판의 수 */
const SETTLED_LIMIT = 20;

export function defaultProfile(): Profile {
  return {
    gold: 0,
    upgrades: {},
    bosses: [],
    records: { time: 0, kills: 0, loopBest: 0, wins: 0 },
    settings: { ...DEFAULT_SETTINGS },
    character: CHARACTERS[0].id,
    tier: 0,
    tiers: {},
    stamps: [],
    guides: [],
    settled: [],
  };
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function parseSettings(value: unknown, stamps: number): Settings {
  const saved = object(value);
  const settings: Settings = { ...DEFAULT_SETTINGS };
  for (const key of ['sound', 'shake', 'damageNumbers', 'reducedEffects'] as const) {
    const item = saved[key];
    if (typeof item === 'boolean') settings[key] = item;
  }
  const { volume } = saved;
  if (typeof volume === 'number' && volume >= 0 && volume <= 1) settings.volume = volume;
  const ink = INKS.find((item) => item.id === saved.ink);
  if (ink && ink.stamps <= stamps) settings.ink = ink.id;
  return settings;
}

function parseUpgrades(value: unknown): Profile['upgrades'] {
  const saved = object(value);
  const upgrades: Profile['upgrades'] = {};
  for (const { id, maxLevel } of META) {
    const level = Math.min(maxLevel, Math.floor(amount(saved[id])));
    if (level > 0) upgrades[id] = level;
  }
  return upgrades;
}

/**
 * 1.0은 누구로 이겼는지 적지 않았다. 이긴 적이 있으면 그때 쓸 수 있던 캐릭터는 모두 이긴 것으로 본다.
 * 다음 단계를 고를 수 있게 될 뿐이고, 이미 한 일을 다시 시키지 않는다.
 */
function parseTiers(value: unknown, profile: Profile): Profile['tiers'] {
  const tiers: Profile['tiers'] = {};
  if (value === undefined && profile.records.wins > 0) {
    for (const item of CHARACTERS) if (isUnlocked(profile, item)) tiers[item.id] = 0;
    return tiers;
  }
  const saved = object(value);
  for (const { id } of CHARACTERS) {
    if (typeof saved[id] !== 'number') continue;
    tiers[id] = Math.min(TIERS.length, Math.floor(amount(saved[id])));
  }
  return tiers;
}

/** 1.1에서 더한 칸. 1.0의 저장에는 하나도 없다. */
function parseAdded(saved: Loose, profile: Profile): void {
  const known = new Set<unknown>(STAMPS.map((stamp) => stamp.id));
  const stamps = list(saved.stamps).filter((id) => known.has(id)) as StampId[];
  profile.stamps = [...new Set(stamps)];
  profile.tiers = parseTiers(saved.tiers, profile);
  profile.tier = Math.min(TIERS.length, Math.floor(amount(saved.tier)));
  // 1.0에서 이미 해 본 사람에게는 첫 판 안내를 띄우지 않는다.
  const veteran = saved.guides === undefined && profile.records.time > 0;
  profile.guides = GUIDES.filter((id) => veteran || list(saved.guides).includes(id));
  profile.settled = list(saved.settled).filter((id) => typeof id === 'string');
}

/** 읽을 수 없으면 통째로, 한 칸만 이상하면 그 칸만 초기값으로 되돌린다. */
export function parseProfile(raw: string | null): Profile {
  const profile = defaultProfile();
  let saved: Loose;
  try {
    saved = object(JSON.parse(raw ?? 'null'));
  } catch {
    return profile;
  }
  if (saved.version !== VERSION) return profile;
  const records = object(saved.records);
  const bosses = list(saved.bosses);
  profile.gold = Math.floor(amount(saved.gold));
  profile.upgrades = parseUpgrades(saved.upgrades);
  profile.bosses = BOSSES.map((boss) => boss.id).filter((id) => bosses.includes(id));
  profile.records = {
    time: amount(records.time),
    kills: Math.floor(amount(records.kills)),
    loopBest: Math.floor(amount(records.loopBest)),
    wins: Math.floor(amount(records.wins)),
  };
  parseAdded(saved, profile);
  profile.settings = parseSettings(saved.settings, profile.stamps.length);
  const character = CHARACTERS.find((item) => item.id === saved.character);
  if (character && isUnlocked(profile, character)) profile.character = character.id;
  return profile;
}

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

/** 다음 레벨의 값. 끝까지 올렸으면 null */
export function priceOf(profile: Profile, item: MetaData): number | null {
  const level = profile.upgrades[item.id] ?? 0;
  return level < item.maxLevel ? item.prices[level] : null;
}

/** 살 수 있으면 사고 true */
export function buy(profile: Profile, id: MetaId): boolean {
  const item = META.find((entry) => entry.id === id);
  const price = item ? priceOf(profile, item) : null;
  if (price === null || profile.gold < price) return false;
  profile.gold -= price;
  profile.upgrades[id] = (profile.upgrades[id] ?? 0) + 1;
  return true;
}

export function recordBoss(profile: Profile, id: BossId): void {
  if (!profile.bosses.includes(id)) profile.bosses.push(id);
}

/** 끝나지 않은 판도 이만큼은 언제나 알 수 있다. 저장된 판에 함께 적어 둔다. */
export interface RunSummary {
  time: number;
  level: number;
  character: CharacterId;
  tier: number;
  kills: number;
  loopBest: number;
  /** 지금 끝나면 받는 골드. 도장 몫은 들어 있지 않다. */
  gold: number;
  bosses: readonly BossId[];
  /** 이 판에서 찍은 도장 */
  stamps: readonly StampId[];
}

export interface Payout {
  gold: number;
  /** 이번에 처음 찍은 도장. 하나에 STAMP_GOLD씩 이미 더했다. */
  stamps: StampId[];
}

/** 끝난 판의 골드와 기록을 더한다. 같은 id의 판은 한 번만 받고, 이미 받았으면 null이다. */
export function recordRun(
  profile: Profile,
  id: string,
  run: RunSummary,
  won: boolean,
): Payout | null {
  if (profile.settled.includes(id)) return null;
  profile.settled = [...profile.settled, id].slice(-SETTLED_LIMIT);
  const { records } = profile;
  const stamps = run.stamps.filter((stamp) => !profile.stamps.includes(stamp));
  profile.stamps.push(...stamps);
  profile.gold += run.gold + stamps.length * STAMP_GOLD;
  records.time = Math.max(records.time, run.time);
  records.kills = Math.max(records.kills, run.kills);
  records.loopBest = Math.max(records.loopBest, run.loopBest);
  for (const boss of run.bosses) recordBoss(profile, boss);
  if (won) {
    records.wins += 1;
    profile.tiers[run.character] = Math.max(profile.tiers[run.character] ?? 0, run.tier);
  }
  return { gold: run.gold, stamps };
}
