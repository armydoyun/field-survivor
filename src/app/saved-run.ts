/** 하던 판을 글로 바꾸고 되읽는다. GameState에는 Map · Set · 함수 · 무한대가 없어 JSON 그대로다. */
import { BOSSES } from '../data/bosses.ts';
import { CHARACTERS } from '../data/characters.ts';
import { RULES_VERSION } from '../data/rules.ts';
import type { StageId } from '../data/schema.ts';
import { STAGES } from '../data/stages/index.ts';
import { STAMPS } from '../data/stamps.ts';
import { createRun, earnedGold } from '../sim/index.ts';
import type { GameState } from '../sim/types.ts';
import { amount, object } from './loose-json.ts';
import type { RunSummary } from './payout.ts';

export interface SavedRun {
  /** 판마다 하나. 골드를 이미 준 판인지 가린다. */
  id: string;
  /** 마지막으로 이 판을 잡은 탭 */
  owner: string;
  summary: RunSummary;
  /** 규칙이 바뀌었거나 모양이 깨져 이어할 수 없으면 null. 그래도 summary의 골드는 준다. */
  state: GameState | null;
}

export function summarize(state: Readonly<GameState>): RunSummary {
  const { config, stats, time, player } = state;
  return {
    time,
    level: player.level,
    character: config.characterId,
    tier: config.tier,
    stage: config.stage,
    kills: stats.kills,
    loopBest: stats.loopBest,
    gold: earnedGold(state),
    bosses: stats.bosses,
    stamps: stats.stamps,
  };
}

export function encodeRun(id: string, owner: string, state: Readonly<GameState>): string {
  // 이벤트는 이미 화면과 소리로 넘어갔고, 다음 틱이 시작할 때 비워진다.
  const kept = { ...state, events: [] };
  return JSON.stringify({
    rules: RULES_VERSION,
    id,
    owner,
    summary: summarize(state),
    state: kept,
  });
}

function kindOf(value: unknown): string {
  if (Array.isArray(value)) return 'array';
  return value === null ? 'null' : typeof value;
}

/** 갓 만든 판과 칸의 이름 · 종류가 같은가. 목록의 속까지는 보지 않는다. */
function sameShape(value: unknown, model: unknown): boolean {
  if (kindOf(value) !== kindOf(model)) return false;
  if (kindOf(model) !== 'object') return true;
  const [saved, wanted] = [object(value), object(model)];
  return Object.keys(wanted).every((key) => sameShape(saved[key], wanted[key]));
}

/** 1.4까지의 판에는 지면이 없다. 1지면으로 읽는다. 모르는 지면은 null */
function parseStage(value: unknown): StageId | null {
  if (value === undefined) return 'grid';
  return STAGES.find(({ id }) => id === value)?.id ?? null;
}

function parseState(value: unknown, summary: RunSummary): GameState | null {
  const { character: characterId } = summary;
  const old = object(value);
  const stage = parseStage(object(old.config).stage);
  if (!stage) return null;
  const saved: Record<string, unknown> = { ...old, config: { ...object(old.config), stage } };
  // 낙서가 없는 저장은 이어한 뒤부터 그린다.
  saved.doodle ??= { path: [], merged: [], loops: [], bosses: [] };
  const model = createRun({ seed: 0, characterId, meta: {} });
  const choosing = saved.status === 'choosing';
  if (!choosing && saved.status !== 'running') return null;
  // 고르는 중에만 choices가 목록이다.
  if (!sameShape(saved, { ...model, choices: choosing ? [] : null })) return null;
  return object(old.config).characterId === characterId ? (saved as unknown as GameState) : null;
}

/** 알아볼 수 없으면 null */
export function decodeRun(raw: string | null): SavedRun | null {
  let saved;
  try {
    saved = object(JSON.parse(raw ?? 'null'));
  } catch {
    return null;
  }
  const { id, owner, rules } = saved;
  const told = object(saved.summary);
  const character = CHARACTERS.find((item) => item.id === told.character);
  if (typeof id !== 'string' || typeof owner !== 'string' || !character) return null;
  const has = (list: unknown, item: string) => Array.isArray(list) && list.includes(item);
  const summary: RunSummary = {
    time: amount(told.time),
    level: Math.floor(amount(told.level)),
    character: character.id,
    tier: Math.floor(amount(told.tier)),
    stage: parseStage(told.stage) ?? 'grid',
    kills: Math.floor(amount(told.kills)),
    loopBest: Math.floor(amount(told.loopBest)),
    gold: Math.floor(amount(told.gold)),
    bosses: BOSSES.map((boss) => boss.id).filter((item) => has(told.bosses, item)),
    stamps: STAMPS.map((stamp) => stamp.id).filter((item) => has(told.stamps, item)),
  };
  const state = rules === RULES_VERSION ? parseState(saved.state, summary) : null;
  return { id, owner, summary, state };
}
