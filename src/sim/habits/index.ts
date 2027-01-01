/** 캐릭터마다의 버릇 목록. 올가미 · 선 · 한 틱의 순서가 여기서 찾아 부른다. */
import { QUICK } from '../../data/habits.ts';
import { LOOP } from '../../data/rules.ts';
import type { CharacterId } from '../../data/schema.ts';
import type { GameState, Modifiers, Point, SimContext } from '../types.ts';
import { neat } from './drafter.ts';
import { hush } from './librarian.ts';
import { paint, tickPools } from './painter.ts';
import { pop } from './prankster.ts';
import { proofread } from './proofreader.ts';

/** 선을 긋는 법: 길이의 배수 · 재사용(과 아래 끝) · 닫힌 뒤 무적 */
export interface LineRule {
  length: number;
  cooldown: number;
  floor: number;
  invulnerable: number;
}

export interface Habit {
  /** 지우기 전에: 올가미 피해와 적 탄 지우기가 미치는 고리. 나머지 일은 그은 고리를 쓴다. */
  widen?(state: GameState, drawn: Point[]): Point[];
  /** 지운 뒤: 살아남은 것과 지나간 자리에 하는 일 */
  after?(state: GameState, drawn: Point[], kills: number): void;
  /** 틱마다(적과 무기가 움직인 뒤) */
  tick?(ctx: SimContext): void;
  line?: LineRule;
}

const NONE: Habit = {};

const PLAIN: LineRule = {
  length: 1,
  cooldown: LOOP.cooldown,
  floor: 0,
  invulnerable: LOOP.invulnerable,
};

/** 서기는 버릇이 없다(선이 긴 것이 전부다). */
const HABITS: Partial<Record<CharacterId, Habit>> = {
  drafter: { widen: neat },
  librarian: { after: hush },
  painter: { after: paint, tick: tickPools },
  prankster: { after: pop, line: QUICK },
  proofreader: { tick: proofread },
};

export function habitOf(id: CharacterId): Habit {
  return HABITS[id] ?? NONE;
}

export function lineOf(id: CharacterId): LineRule {
  return habitOf(id).line ?? PLAIN;
}

export function trailLength(id: CharacterId, mods: Readonly<Modifiers>): number {
  return LOOP.length * (1 + mods.trail) * lineOf(id).length;
}
