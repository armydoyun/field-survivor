/** 캐릭터마다의 버릇 목록. 올가미를 닫는 순간의 순서(systems/lasso.ts)가 부른다. */
import type { CharacterId } from '../../data/schema.ts';
import type { GameState, Point } from '../types.ts';
import { neat } from './drafter.ts';
import { hush } from './librarian.ts';

export interface Habit {
  /** 지우기 전에: 올가미 피해와 적 탄 지우기가 미치는 고리. 나머지 일은 그은 고리를 쓴다. */
  widen?(state: GameState, drawn: Point[]): Point[];
  /** 지운 뒤: 살아남은 것에게 하는 일 */
  after?(state: GameState, drawn: Point[]): void;
}

const NONE: Habit = {};

/** 서기는 버릇이 없다(선이 긴 것이 전부다). */
const HABITS: Partial<Record<CharacterId, Habit>> = {
  drafter: { widen: neat },
  librarian: { after: hush },
};

export function habitOf(state: Readonly<GameState>): Habit {
  return HABITS[state.config.characterId] ?? NONE;
}
