/** 저장된 글을 기록으로 읽는다. 이상한 칸은 초기값으로 되돌리고 1.0의 저장도 읽는다. */
import { NOTE_IDS } from '../data/book/notes.ts';
import { BOSSES } from '../data/bosses.ts';
import { ENEMIES } from '../data/enemies.ts';
import type { FoeId } from '../data/schema.ts';
import { CHARACTERS } from '../data/characters.ts';
import { INKS } from '../data/inks.ts';
import { META } from '../data/meta.ts';
import type { GuideId, StampId } from '../data/schema.ts';
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import type { Settings } from '../data/settings.ts';
import { PUBLIC_STAGES } from '../data/stages/index.ts';
import { STAMPS } from '../data/stamps.ts';
import { TIERS } from '../data/tiers.ts';
import { amount, object } from './loose-json.ts';
import type { Loose } from './loose-json.ts';
import { VERSION, defaultProfile } from './profile.ts';
import type { Coats, Profile } from './profile.ts';
import { allowedStage, isUnlocked } from './unlocks.ts';

const GUIDES: readonly GuideId[] = ['loop', 'choice', 'chest'];
function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function parseSettings(value: unknown, stamps: number): Settings {
  const saved = object(value);
  const settings: Settings = { ...DEFAULT_SETTINGS };
  const flags = [
    'sound',
    'shake',
    'damageNumbers',
    'allNumbers',
    'reducedEffects',
    'notes',
  ] as const;
  for (const key of flags) {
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

const parseTier = (value: unknown) => Math.min(TIERS.length, Math.floor(amount(value)));

function parseCleared(value: unknown): Coats['tiers'] {
  const saved = object(value);
  const tiers: Coats['tiers'] = {};
  for (const { id } of CHARACTERS) {
    if (typeof saved[id] === 'number') tiers[id] = parseTier(saved[id]);
  }
  return tiers;
}

/**
 * 1.0은 누구로 이겼는지 적지 않았다. 이긴 적이 있으면 그때 쓸 수 있던 캐릭터는 모두 이긴 것으로 본다.
 * 다음 단계를 고를 수 있게 될 뿐이고, 이미 한 일을 다시 시키지 않는다.
 */
function parseTiers(value: unknown, profile: Profile): Profile['tiers'] {
  if (value !== undefined || profile.records.wins === 0) return parseCleared(value);
  const tiers: Profile['tiers'] = {};
  for (const item of CHARACTERS) if (isUnlocked(profile, item)) tiers[item.id] = 0;
  return tiers;
}

/** 1.1에서 더한 칸. 1.0의 저장에는 하나도 없다. */
function parseAdded(saved: Loose, profile: Profile): void {
  const known = new Set<unknown>(STAMPS.map((stamp) => stamp.id));
  const stamps = list(saved.stamps).filter((id) => known.has(id)) as StampId[];
  profile.stamps = [...new Set(stamps)];
  profile.tiers = parseTiers(saved.tiers, profile);
  profile.tier = parseTier(saved.tier);
  // 1.0에서 이미 해 본 사람에게는 첫 판 안내를 띄우지 않는다.
  const veteran = saved.guides === undefined && profile.records.time > 0;
  profile.guides = GUIDES.filter((id) => veteran || list(saved.guides).includes(id));
  profile.settled = list(saved.settled).filter((id) => typeof id === 'string');
}

/** 1.5에서 더한 칸: 고른 지면과, 1지면이 아닌 지면의 덧칠 */
function parseStages(saved: Loose, profile: Profile): void {
  const stages = object(saved.stages);
  for (const { id } of PUBLIC_STAGES.slice(1)) {
    if (stages[id] === undefined) continue;
    const { tier, tiers } = object(stages[id]);
    profile.stages[id] = { tier: parseTier(tier), tiers: parseCleared(tiers) };
  }
  const last = PUBLIC_STAGES.find(({ id }) => id === saved.stage);
  if (last) profile.stage = allowedStage(profile, last.id);
}

function parseSeen(value: unknown): Profile['seen'] {
  const saved = object(value);
  const seen: Profile['seen'] = {};
  for (const { id } of [...ENEMIES, ...BOSSES]) {
    const foe = id as FoeId;
    if (saved[foe] !== undefined) seen[foe] = Math.floor(amount(saved[foe]));
  }
  return seen;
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
  const notes = list(saved.notes);
  profile.notes = NOTE_IDS.filter((id) => notes.includes(id));
  profile.practiced = saved.practiced === true;
  profile.seen = parseSeen(saved.seen);
  parseStages(saved, profile);
  profile.settings = parseSettings(saved.settings, profile.stamps.length);
  const character = CHARACTERS.find((item) => item.id === saved.character);
  if (character && isUnlocked(profile, character)) profile.character = character.id;
  return profile;
}
