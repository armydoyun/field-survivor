/** 판 밖에 남는 것(골드 · 강화 · 해금 · 기록 · 도장 · 설정)의 모양과 초기값. */
import { CHARACTERS } from '../data/characters.ts';
import type {
  BossId,
  CharacterId,
  FoeId,
  GuideId,
  MetaId,
  NoteId,
  StageId,
  StampId,
} from '../data/schema.ts';
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import type { Settings } from '../data/settings.ts';
import { STAGES, stageData } from '../data/stages/index.ts';

export interface Records {
  /** 가장 오래 버틴 시간(초) */
  time: number;
  kills: number;
  loopBest: number;
  wins: number;
}

/** 한 지면의 덧칠. 지면마다 따로 센다. */
export interface Coats {
  /** 마지막으로 고른 덧칠 단계. 쓸 때는 allowedTier로 한 번 더 거른다. */
  tier: number;
  /** 캐릭터마다 이긴 가장 높은 덧칠 단계. 없으면 아직 못 이겼다(0은 덧칠 없이 이긴 것). */
  tiers: Partial<Record<CharacterId, number>>;
}

/** tier와 tiers는 1지면의 것이다. 1.4까지의 저장과 같은 자리라 그대로 둔다. */
export interface Profile extends Coats {
  gold: number;
  upgrades: Partial<Record<MetaId, number>>;
  /** 한 번이라도 잡은 보스. 캐릭터 해금의 근거 */
  bosses: BossId[];
  records: Records;
  settings: Settings;
  /** 마지막으로 고른 캐릭터 */
  character: CharacterId;
  /** 마지막으로 고른 지면. 쓸 때는 allowedStage로 한 번 더 거른다. */
  stage: StageId;
  /** 1지면이 아닌 지면의 덧칠. 읽고 쓸 때는 coatsOf를 쓴다. */
  stages: Partial<Record<StageId, Coats>>;
  /** 찍은 도장. 찍은 순서대로 */
  stamps: StampId[];
  /** 이미 본 첫 판 안내 */
  guides: GuideId[];
  /** 이미 본 쪽지(2.3에서 더한 칸) */
  notes: NoteId[];
  /** 연습장을 끝냈거나 건너뛰었다(2.3에서 더한 칸). 저절로는 다시 열지 않는다. */
  practiced: boolean;
  /** 만난 적 · 보스와 지금까지 지운 수(도감). 칸이 있으면 만난 것이고 0은 아직 못 지웠다. */
  seen: Partial<Record<FoeId, number>>;
  /** 골드를 이미 준 판의 id. 최근 것만 남긴다. 두 탭에서 같은 판의 골드를 두 번 주지 않게 한다. */
  settled: string[];
}

/**
 * 저장 모양의 판 번호. 다르면 통째로 초기화되므로, 올리려면 옮기는 코드를 함께 쓴다.
 * 1.1과 1.5의 새 칸은 더하기만 했으므로 1.0의 저장과 같은 번호다.
 */
export const VERSION = 1;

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
    stage: STAGES[0].id,
    stages: {},
    stamps: [],
    guides: [],
    notes: [],
    practiced: false,
    seen: {},
    settled: [],
  };
}

/** 그 지면의 덧칠. 받은 것을 고치면 기록이 바뀐다. */
export function coatsOf(profile: Profile, stage: StageId): Coats {
  if (stage === STAGES[0].id) return profile;
  // 공개 전의 지면은 기록에 남기지 않는다. 고쳐도 버려지는 빈 것을 준다.
  if (stageData(stage).hidden) return { tier: 0, tiers: {} };
  return (profile.stages[stage] ??= { tier: 0, tiers: {} });
}
