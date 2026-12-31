/** 이벤트 → 낼 소리. 어떤 일에 어떤 소리가 나는지 여기서 정한다. */
import type { GameEvent } from '../sim/types.ts';
import type { SoundName } from './sounds.ts';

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
};

export interface Streak {
  count: number;
  last: number;
}

function pickupCue(kind: string, streak: Streak, now: number): Cue {
  if (kind === 'chest') return { name: 'chest', amount: 0 };
  if (kind === 'star') return { name: 'star', amount: 0 };
  streak.count = now - streak.last < STREAK_GAP ? streak.count + 1 : 0;
  streak.last = now;
  return { name: 'gem', amount: streak.count };
}

/** 일어난 일 하나에 낼 소리. 없으면 null */
export function cueFor(event: GameEvent, streak: Streak, now: number): Cue | null {
  switch (event.type) {
    case 'fire':
      return { name: FIRE[event.weapon] ?? 'tick', amount: 0 };
    case 'loop':
      return { name: event.kills > 0 || event.hits > 0 ? 'loop' : 'swish', amount: event.kills };
    case 'hit':
      // 올가미의 타격은 올가미 소리가 대신한다.
      return event.source === 'loop' ? null : { name: 'hit', amount: 0 };
    case 'kill':
      return event.source === 'loop' ? null : { name: 'kill', amount: 0 };
    case 'pickup':
      return pickupCue(event.kind, streak, now);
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
