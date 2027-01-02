/** 봇 한 판을 끝까지 돌리고 균형을 볼 때 쓰는 것만 추린다. */
import { CHARACTERS } from '../../src/data/characters.ts';
import { passiveData } from '../../src/data/passives.ts';
import { TICK } from '../../src/data/rules.ts';
import { choose, createRun, step } from '../../src/sim/index.ts';
import { newWeapon } from '../../src/sim/create-run.ts';
import { computeMods } from '../../src/sim/mods.ts';
import { isItem } from '../../src/sim/systems/items.ts';
import type {
  BossId,
  CharacterId,
  DamageSource,
  FoeId,
  GameState,
  ItemId,
  MetaId,
  PassiveId,
  StageId,
  WeaponId,
} from '../../src/sim/types.ts';
import { createBot } from './bot.ts';
import type { BotKind } from './bot.ts';

export interface PlaySpec {
  seed: number;
  bot: BotKind;
  minutes: number;
  god: boolean;
  meta: Partial<Record<MetaId, number>>;
  /** 덧칠 단계 */
  tier: number;
  stage: StageId;
  /** 처음부터 끝까지 키워 들고 시작하는 도구. 도구의 힘을 견줄 때 쓴다. */
  gift: PassiveId | null;
  /** 시작 무기에 더해 GIFT_LEVEL로 들고 시작하는 무기. 피해로 견줄 수 없는 무기(테이프)를 견줄 때 쓴다. */
  arm?: WeaponId | null;
  /** 모든 판을 이 캐릭터로. 없으면 시드마다 돌아가며 고른다. */
  character?: CharacterId | null;
}

export interface Report {
  spec: PlaySpec;
  character: string;
  status: GameState['status'];
  minutes: number;
  level: number;
  /** 매분의 레벨. levels[5]는 5분 */
  levels: number[];
  kills: number;
  /** 한꺼번에 있던 적의 가장 많은 수(성능 상한과 견준다) */
  peak: number;
  loops: number;
  loopKills: number;
  loopBest: number;
  /** 구간(0–5분 · 5–10분 · 10분 뒤)마다의 처치와 올가미 처치 */
  spans: { kills: number; loopKills: number }[];
  damage: Partial<Record<DamageSource, number>>;
  /** 무기를 들고 있던 시간(분) */
  held: Partial<Record<DamageSource, number>>;
  build: string;
  /** 보스마다 나타난 뒤 잡기까지(초). 못 잡았으면 없다. */
  bosses: Partial<Record<BossId, number>>;
  /** 감싸기가 통한 횟수 */
  wraps: GameState['stats']['wraps'];
  /** 맞은 횟수 */
  hurts: number;
  /** 무엇에게 맞았는가 */
  hurtBy: Partial<Record<FoeId, number>>;
  /** 쉼표가 선을 끊은 횟수 */
  cuts: number;
  /** 놓인 낙서 상자와 그 가운데 연 것 */
  boxes: { drop: number; open: number };
  /** 주운 문구 아이템 */
  items: Partial<Record<ItemId, number>>;
  /** 지면 고유 사건: 시작한 수, 상을 받은 수, 채운 칸이나 박에 맞춘 수 */
  challenges: { start: number; solved: number; score: number; miss: number };
}

const CHARACTER_ORDER = CHARACTERS.map(({ id }) => id);
/** 올가미 도구 3종의 끝. 다른 도구도 여기까지만 주어 견준다. */
const GIFT_LEVEL = 3;
const TICKS_PER_MINUTE = Math.round(60 / TICK);
const SPAN_ENDS = [5, 10];

/** 규칙이 망가지면 여기서 멈춘다. */
function verify(state: GameState): void {
  const bodies = [state.player, ...state.enemies, ...state.shots];
  if (bodies.every((body) => Number.isFinite(body.x) && Number.isFinite(body.y))) return;
  throw new Error(`좌표가 깨졌다: ${state.time.toFixed(1)}초`);
}

function give(state: GameState, id: PassiveId): void {
  state.passives = [{ id, level: Math.min(GIFT_LEVEL, passiveData(id).maxLevel) }];
  state.mods = computeMods(state.config, state.passives);
  state.player.maxHp += state.mods.maxHp;
  state.player.hp = state.player.maxHp;
}

/** 이미 시작 무기로 든 것이면 그것을 키운다. */
function arm(state: GameState, id: WeaponId): void {
  const others = state.weapons.filter((slot) => slot.id !== id);
  state.weapons = [...others, { ...newWeapon(id), level: GIFT_LEVEL }];
}

export function play(spec: PlaySpec): Report {
  const characterId = spec.character ?? CHARACTER_ORDER[(spec.seed - 1) % CHARACTER_ORDER.length];
  const { seed, meta, tier, stage } = spec;
  const state = createRun({ seed, characterId, meta, tier, stage });
  if (spec.gift) give(state, spec.gift);
  if (spec.arm) arm(state, spec.arm);
  const bot = createBot(spec.bot, spec.seed);
  const levels = [1];
  /** 구간이 끝날 때까지의 누적 처치 */
  const marks: Report['spans'] = [];
  const spawned: Partial<Record<BossId, number>> = {};
  const bosses: Report['bosses'] = {};
  const held: Report['held'] = {};
  const hurtBy: Report['hurtBy'] = {};
  let hurts = 0;
  let cuts = 0;
  const boxes = { drop: 0, open: 0 };
  const items: Report['items'] = {};
  const challenges = { start: 0, solved: 0, score: 0, miss: 0 };
  let peak = 0;
  const over = () => state.status === 'dead' || state.status === 'won';
  for (let tick = 1; tick <= spec.minutes * TICKS_PER_MINUTE && !over(); tick += 1) {
    if (spec.god) state.player.invulnerable = 1;
    step(state, bot.move(state));
    peak = Math.max(peak, state.enemies.length);
    for (const event of state.events) {
      if (event.type === 'hurt') {
        hurts += 1;
        hurtBy[event.foe] = (hurtBy[event.foe] ?? 0) + 1;
      }
      if (event.type === 'cut') cuts += 1;
      if (event.type === 'box' && event.phase !== 'gone') boxes[event.phase] += 1;
      if (event.type === 'challenge' && event.phase !== 'tick' && event.phase !== 'end') {
        challenges[event.phase] += 1;
      }
      if (event.type === 'pickup' && isItem(event.kind)) {
        items[event.kind] = (items[event.kind] ?? 0) + 1;
      }
      if (event.type !== 'boss') continue;
      if (event.phase === 'spawn') spawned[event.boss] = state.time;
      else bosses[event.boss] = state.time - (spawned[event.boss] ?? 0);
    }
    for (const slot of state.weapons) held[slot.id] = (held[slot.id] ?? 0) + 1 / TICKS_PER_MINUTE;
    while (state.choices) choose(state, bot.pick(state));
    if (tick % TICKS_PER_MINUTE !== 0) continue;
    levels.push(state.player.level);
    verify(state);
    if (SPAN_ENDS.includes(tick / TICKS_PER_MINUTE)) {
      marks.push({ kills: state.stats.kills, loopKills: state.stats.loopKills });
    }
  }
  const { stats, player } = state;
  marks.push({ kills: stats.kills, loopKills: stats.loopKills });
  const spans = marks.map((mark, index) => ({
    kills: mark.kills - (marks[index - 1]?.kills ?? 0),
    loopKills: mark.loopKills - (marks[index - 1]?.loopKills ?? 0),
  }));
  return {
    spec,
    character: characterId,
    status: state.status,
    minutes: state.time / 60,
    level: player.level,
    levels,
    kills: stats.kills,
    peak,
    loops: stats.loops,
    loopKills: stats.loopKills,
    loopBest: stats.loopBest,
    spans,
    damage: stats.damage,
    held,
    build: [
      ...state.weapons.map((slot) => `${slot.id}${slot.evolution ?? slot.level}`),
      `lasso${state.lasso.form || state.lasso.level}`,
    ].join(' '),
    bosses,
    wraps: stats.wraps,
    hurts,
    hurtBy,
    cuts,
    boxes,
    items,
    challenges,
  };
}
