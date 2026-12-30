/** 판 밖에 남는 것: 골드, 영구 강화, 잡아 본 보스, 최고 기록, 설정. 화면도 저장 장치도 모른다. */
import { BOSSES } from '../data/bosses.ts';
import { CHARACTERS } from '../data/characters.ts';
import { META } from '../data/meta.ts';
import type { BossId, CharacterData, CharacterId, MetaData, MetaId } from '../data/schema.ts';
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import type { Settings } from '../data/settings.ts';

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
}

/** 저장 모양의 판 번호 */
export const VERSION = 1;

export function defaultProfile(): Profile {
  return {
    gold: 0,
    upgrades: {},
    bosses: [],
    records: { time: 0, kills: 0, loopBest: 0, wins: 0 },
    settings: { ...DEFAULT_SETTINGS },
    character: CHARACTERS[0].id,
  };
}

type Loose = Record<string, unknown>;

function object(value: unknown): Loose {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Loose)
    : {};
}

/** 0 이상의 유한한 수가 아니면 0 */
function amount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

function parseSettings(value: unknown): Settings {
  const saved = object(value);
  const settings: Settings = { ...DEFAULT_SETTINGS };
  for (const key of ['sound', 'shake', 'damageNumbers', 'reducedEffects'] as const) {
    const item = saved[key];
    if (typeof item === 'boolean') settings[key] = item;
  }
  const { volume } = saved;
  if (typeof volume === 'number' && volume >= 0 && volume <= 1) settings.volume = volume;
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
  const bosses: unknown[] = Array.isArray(saved.bosses) ? saved.bosses : [];
  profile.gold = Math.floor(amount(saved.gold));
  profile.upgrades = parseUpgrades(saved.upgrades);
  profile.bosses = BOSSES.map((boss) => boss.id).filter((id) => bosses.includes(id));
  profile.records = {
    time: amount(records.time),
    kills: Math.floor(amount(records.kills)),
    loopBest: Math.floor(amount(records.loopBest)),
    wins: Math.floor(amount(records.wins)),
  };
  profile.settings = parseSettings(saved.settings);
  const character = CHARACTERS.find((item) => item.id === saved.character);
  if (character && isUnlocked(profile, character)) profile.character = character.id;
  return profile;
}

export function isUnlocked(profile: Profile, character: CharacterData): boolean {
  return !character.unlockedBy || profile.bosses.includes(character.unlockedBy);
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

export interface RunOutcome {
  time: number;
  kills: number;
  loopBest: number;
  won: boolean;
  gold: number;
  bosses: readonly BossId[];
}

/** 끝난 판의 골드와 기록을 더한다. 한 판에 한 번만 부른다. */
export function recordRun(profile: Profile, run: RunOutcome): void {
  const { records } = profile;
  profile.gold += run.gold;
  records.time = Math.max(records.time, run.time);
  records.kills = Math.max(records.kills, run.kills);
  records.loopBest = Math.max(records.loopBest, run.loopBest);
  if (run.won) records.wins += 1;
  for (const id of run.bosses) recordBoss(profile, id);
}
