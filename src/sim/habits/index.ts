/** 캐릭터마다의 버릇 목록. 올가미와 한 틱의 순서가 여기서 찾아 부른다. */
import type { CharacterId } from '../../data/schema.ts';
import type { GameState, Point, SimContext } from '../types.ts';
import { neat } from './drafter.ts';
import { hush } from './librarian.ts';
import { paint, tickPools } from './painter.ts';
import { pop } from './prankster.ts';
import { proofread } from './proofreader.ts';

export interface Habit {
  /** 지우기 전에: 올가미 피해와 적 탄 지우기가 미치는 고리. 나머지 일은 그은 고리를 쓴다. */
  widen?(state: GameState, drawn: Point[]): Point[];
  /** 지운 뒤: 살아남은 것과 지나간 자리에 하는 일 */
  after?(state: GameState, drawn: Point[], kills: number): void;
  /** 틱마다(적과 무기가 움직인 뒤) */
  tick?(ctx: SimContext): void;
}

const NONE: Habit = {};

/** 서기는 버릇이 없다(선이 긴 것이 전부다). */
const HABITS: Partial<Record<CharacterId, Habit>> = {
  drafter: { widen: neat },
  librarian: { after: hush },
  painter: { after: paint, tick: tickPools },
  prankster: { after: pop },
  proofreader: { tick: proofread },
};

export function habitOf(id: CharacterId): Habit {
  return HABITS[id] ?? NONE;
}
