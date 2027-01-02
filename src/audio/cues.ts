/** 이벤트 → 낼 소리. 어떤 일에 어떤 소리가 나는지 여기서 정한다. */
import { BOSSES } from '../data/bosses.ts';
import type { FoeAttack } from '../data/schema.ts';
import type { AttackEvent } from '../sim/types/events.ts';
import type { DamageSource, GameEvent, PickupKind } from '../sim/types.ts';
import type { SoundName } from './sounds.ts';

type ChallengeEvent = Extract<GameEvent, { type: 'challenge' }>;

export interface Cue {
  name: SoundName;
  amount: number;
}

/** 이만큼 안에 이어 먹으면 경험치 소리가 한 칸씩 높아진다(초). */
const STREAK_GAP = 0.6;

const FIRE: Partial<Record<string, SoundName>> = {
  pencil: 'pencil',
  ruler: 'ruler',
  stapler: 'stapler',
  band: 'band',
  plane: 'plane',
  eraser: 'rub',
  tape: 'tape',
};

/** 적의 공격마다 [예고, 시작]의 소리. null이면 조용하다. */
const ATTACKS: Record<FoeAttack, { warn: SoundName | null; act: SoundName | null }> = {
  dash: { warn: 'dashWarn', act: 'dash' },
  scatter: { warn: null, act: 'scatter' },
  puddle: { warn: 'puddleWarn', act: 'puddle' },
  blade: { warn: 'bladeWarn', act: 'blade' },
  summon: { warn: null, act: 'summon' },
  suck: { warn: 'suckWarn', act: 'suck' },
  shot: { warn: null, act: 'shot' },
  beat: { warn: 'beatWarn', act: 'beat' },
  hold: { warn: 'holdWarn', act: 'hold' },
  burst: { warn: 'bladeWarn', act: 'puddle' },
  underline: { warn: 'bladeWarn', act: 'scatter' },
  circle: { warn: 'holdWarn', act: 'puddle' },
};

export interface Streak {
  count: number;
  last: number;
}

function pickupCue(kind: PickupKind, streak: Streak, now: number): Cue {
  if (kind === 'chest') return { name: 'chest', amount: 0 };
  if (kind === 'star') return { name: 'star', amount: 0 };
  if (kind === 'candy' || kind === 'broom' || kind === 'whiteout') return { name: kind, amount: 0 };
  streak.count = now - streak.last < STREAK_GAP ? streak.count + 1 : 0;
  streak.last = now;
  return { name: 'gem', amount: streak.count };
}

/** 웅덩이와 칼날은 같은 틱에 여럿이 온다. 겹침 제한(voices.ts)이 한 번만 내게 한다. */
function attackCue(event: AttackEvent): Cue | null {
  const name = ATTACKS[event.attack][event.phase];
  if (!name) return null;
  const boss = BOSSES.some((item) => item.id === event.foe);
  return { name, amount: boss ? 1 : 0 };
}

/** 올가미와 덧그린 고리의 타격 · 처치는 올가미 소리가 대신한다. */
function isLoopDamage(source: DamageSource): boolean {
  return source === 'loop' || source === 'echo';
}

/** 지면 고유 사건. 시간이 다 되어 끝나는 것은 조용하다. */
function challengeCue({ kind, phase }: ChallengeEvent): Cue | null {
  if (phase === 'end') return null;
  if (phase === 'score') return { name: kind === 'beat' ? 'clack' : 'blank', amount: 0 };
  const names = {
    start: 'challengeStart',
    tick: 'beatTick',
    miss: 'misspelt',
    solved: 'solved',
  } as const;
  return { name: names[phase], amount: 0 };
}

/** 일어난 일 하나에 낼 소리. 없으면 null */
export function cueFor(event: GameEvent, streak: Streak, now: number): Cue | null {
  switch (event.type) {
    case 'fire':
      return { name: FIRE[event.weapon] ?? 'tick', amount: 0 };
    case 'loop':
      return { name: event.kills > 0 || event.hits > 0 ? 'loop' : 'swish', amount: event.kills };
    case 'echo':
      return { name: 'echo', amount: event.kills };
    case 'cut':
      return { name: 'cut', amount: 0 };
    case 'erase':
      return { name: 'erase', amount: 0 };
    case 'peel':
      return { name: 'peel', amount: 0 };
    case 'wrap':
      return { name: event.wrap, amount: 0 };
    case 'attack':
      return attackCue(event);
    case 'stamp':
      return { name: 'stamp', amount: 0 };
    case 'hit':
      // 물감은 밟고 있는 동안 거듭 들어가 조용하다.
      if (event.source === 'paint' || isLoopDamage(event.source)) return null;
      return { name: 'hit', amount: 0 };
    case 'kill':
      // 수정액이 지운 것은 수정액 소리가 대신한다.
      if (event.source === 'item' || isLoopDamage(event.source)) return null;
      return { name: 'kill', amount: 0 };
    case 'pickup':
      return pickupCue(event.kind, streak, now);
    case 'forewarn':
      return { name: 'sketch', amount: 0 };
    case 'box':
      // 지워지는 것은 조용하다.
      if (event.phase === 'gone') return null;
      return { name: event.phase === 'open' ? 'boxOpen' : 'sketch', amount: 0 };
    case 'challenge':
      return challengeCue(event);
    case 'boss':
      return { name: event.phase === 'spawn' ? 'bossSpawn' : 'bossDown', amount: 0 };
    case 'end':
      return { name: event.result, amount: 0 };
    case 'hurt':
    case 'levelup':
      return { name: event.type, amount: 0 };
    default:
      return null;
  }
}
