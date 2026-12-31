/** 끝난 판 정산: 골드 · 최고 기록 · 새 도장을 기록에 더한다. 같은 판은 한 번만 받는다. */
import type { BossId, CharacterId, StageId, StampId } from '../data/schema.ts';
import { STAMP_GOLD } from '../data/stamps.ts';
import { coatsOf } from './profile.ts';
import type { Profile } from './profile.ts';

/** 기억해 두는 끝난 판의 수 */
const SETTLED_LIMIT = 20;

export function recordBoss(profile: Profile, id: BossId): void {
  if (!profile.bosses.includes(id)) profile.bosses.push(id);
}

/** 끝나지 않은 판도 이만큼은 언제나 알 수 있다. 저장된 판에 함께 적어 둔다. */
export interface RunSummary {
  time: number;
  level: number;
  character: CharacterId;
  tier: number;
  stage: StageId;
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
  if (won) records.wins += 1;
  if (won) {
    const { tiers } = coatsOf(profile, run.stage);
    tiers[run.character] = Math.max(tiers[run.character] ?? 0, run.tier);
  }
  return { gold: run.gold, stamps };
}
