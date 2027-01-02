/**
 * 적의 버릇. 몇 번 겪은 사람이 아는 만큼만 안다: 예고 뒤에 어디까지 굴러가 얼마나 쉬는가,
 * 언제부터 언제까지 빨아들이는가. 감쌀 수 있는 순간도 여기서 어림한다.
 */
import { CRUMPLE, METRONOME, REDPEN, SHREDDER } from '../../src/data/bosses.ts';
import { CLIP, CURSIVE, STACCATO } from '../../src/data/enemies.ts';
import { BOSS_ENTRANCE, BOX, QUIZ } from '../../src/data/events.ts';
import { BEAT } from '../../src/data/rules.ts';
import { cardSize } from '../../src/sim/systems/spelling.ts';
import type { Enemy, GameState, Point, WordCard } from '../../src/sim/types.ts';

/** t초 뒤의 모습 */
export type Mood = 'walk' | 'still' | 'dash';

interface Dash {
  speed: number;
  /** 구르기 시작 · 멈춤 · 다시 걷기까지(초) */
  from: number;
  until: number;
  up: number;
}

export function dashOf(enemy: Enemy): Dash | null {
  if (enemy.type !== 'crumple' && enemy.type !== 'clip') return null;
  const { dashSpeed, dashTime } = enemy.type === 'crumple' ? CRUMPLE : CLIP;
  const rest = enemy.type === 'crumple' ? CRUMPLE.rest : 0;
  if (enemy.phase !== 'windup' && enemy.phase !== 'act') return null;
  const from = enemy.phase === 'windup' ? enemy.timer : 0;
  const until = enemy.phase === 'windup' ? from + dashTime : enemy.timer;
  return { speed: dashSpeed, from, until, up: until + rest };
}

/** 빨아들이기의 시작과 끝(초). 걷는 동안에는 언제 시작할지 모른다. */
function suckOf(enemy: Enemy): { from: number; until: number } | null {
  if (enemy.type !== 'shredder') return null;
  const haste = enemy.hp < enemy.maxHp * SHREDDER.rageAt ? SHREDDER.rageHaste : 1;
  if (enemy.phase === 'act') return { from: 0, until: enemy.timer / haste };
  if (enemy.phase !== 'windup') return null;
  const from = enemy.timer / haste;
  return { from, until: from + SHREDDER.suckTime / haste };
}

/** 서서 감쌀 수 있는 동안: 늘임표와 동그라미 치기 */
const STANDS: Partial<Record<Enemy['type'], number>> = {
  metronome: METRONOME.holdTime,
  redpen: REDPEN.draw,
};

/** 그 시작과 끝(초). 추가 끝까지 기울기 · 원을 겨누기 시작하면 안다. */
function restOf(enemy: Enemy): { from: number; until: number } | null {
  const time = STANDS[enemy.type];
  if (!time || enemy.phase === 'move') return null;
  if (enemy.phase === 'act') return { from: 0, until: enemy.timer };
  return { from: enemy.timer, until: enemy.timer + time };
}

/** 곧게 지나가는 줄은 방향을 바꾸지 않는다. */
export function goesStraight(enemy: Enemy): boolean {
  return enemy.type === 'note';
}

/** 스타카토의 뜀. 동그라미를 보고 now(판의 시각)부터 언제 뛰어 언제 내리는지 안다. */
export function leapOf(
  enemy: Enemy,
  now: number,
): { to: Point; from: number; until: number } | null {
  if (enemy.type !== 'staccato' || !enemy.landing) return null;
  const from = enemy.memory.leapBeat * BEAT - now;
  return { to: enemy.landing, from, until: from + BEAT };
}

/** 불붙은 느낌표는 그 자리에 선다. */
export function isLit(enemy: Enemy): boolean {
  return enemy.type === 'bang' && enemy.memory.fuse !== undefined;
}

/** 선에 올라탄 흘림 글씨는 닫을 때 함께 맞는다. */
export function isRiding(enemy: Enemy): boolean {
  return enemy.type === 'cursive' && enemy.memory.riding === 1;
}

/** 표시가 없을 때의 걸음. 박자마다 뛰는 것은 평균 빠르기로 어림한다. */
export function paceOf(enemy: Enemy): number {
  if (isRiding(enemy)) return CURSIVE.ride;
  if (enemy.type !== 'staccato') return enemy.speed;
  return STACCATO.leap / (STACCATO.cycle * BEAT);
}

/** 보스가 다 그려지기까지 남은 시간(초). 그동안은 서 있고 서로 닿지 않는다. */
export function drawingLeft(enemy: Enemy): number {
  return Math.max(0, BOSS_ENTRANCE.time - (enemy.entrance ?? BOSS_ENTRANCE.time));
}

/** 감싸기에 걸려 있거나 그려지는 동안에는 몸에 닿아도 아프지 않다. */
export function isLimp(enemy: Enemy, time: number): boolean {
  return Math.max(enemy.wrap?.held ?? 0, drawingLeft(enemy)) > time;
}

export function moodAt(enemy: Enemy, time: number): Mood {
  if (Math.max(enemy.stun, enemy.wrap?.held ?? 0, drawingLeft(enemy)) > time) return 'still';
  const dash = dashOf(enemy);
  if (dash) {
    if (time < dash.from) return 'still';
    if (time < dash.until) return 'dash';
    return time < dash.up ? 'still' : 'walk';
  }
  const suck = suckOf(enemy);
  if (suck) return time < suck.until + SHREDDER.rest ? 'still' : 'walk';
  const rest = restOf(enemy);
  if (rest) return time < rest.until ? 'still' : 'walk';
  return enemy.phase === 'rest' && time < enemy.timer ? 'still' : 'walk';
}

/** t초 뒤에 플레이어가 끌려가는 빠르기 */
export function pullAt(enemy: Enemy, time: number): number {
  const suck = suckOf(enemy);
  if (!suck || (enemy.wrap?.held ?? 0) > 0) return 0;
  return time >= suck.from && time < suck.until ? SHREDDER.pull : 0;
}

/** 감쌀 만한 것. center 둘레를 from ~ until(초) 사이에 닫으면 통한다. */
export interface Chance {
  key: string;
  center: Point;
  radius: number;
  from: number;
  until: number;
}

/** 보스가 멈출 자리와 그동안 */
function bossChance(enemy: Enemy): Chance | null {
  const { wrap, x, y, radius } = enemy;
  if (!wrap || wrap.held > 0) return null;
  const at = (center: Point, from: number, until: number): Chance | null => {
    const open = Math.max(from, wrap.cooldown, drawingLeft(enemy));
    return open < until ? { key: `boss${enemy.id}`, center, radius, from: open, until } : null;
  };
  const suck = suckOf(enemy);
  if (suck) return at({ x, y }, suck.from, suck.until);
  // 걷는 동안에도 둘레를 돌고 있으면 빨아들이기 시작할 때 돌던 길이 그대로 고리가 된다.
  if (enemy.type === 'shredder') return at({ x, y }, 0, Infinity);
  const rest = restOf(enemy);
  if (rest) return at({ x, y }, rest.from, rest.until);
  if (enemy.type !== 'crumple') return null;
  if (enemy.phase === 'rest') return at({ x, y }, 0, enemy.timer);
  const dash = dashOf(enemy);
  if (!dash) return null;
  const reach = dash.speed * (dash.until - dash.from);
  const land = { x: x + Math.cos(enemy.angle) * reach, y: y + Math.sin(enemy.angle) * reach };
  return at(land, dash.until, dash.up);
}

/** 빈칸 문제에서 아직 못 채운 칸 */
export function blanksLeft({ challenges }: GameState): Point[] {
  return challenges.flatMap((item) =>
    item.kind === 'quiz' ? item.blanks.filter((blank) => !blank.done) : [],
  );
}

/** 맞춤법에서 감쌀 카드. 봇은 어느 쪽이 틀렸는지 안다(손의 성공률만 본다). */
export function wrongCards({ challenges }: GameState): WordCard[] {
  return challenges.flatMap((item) =>
    item.kind === 'spelling' ? item.cards.filter((card) => card.wrong) : [],
  );
}

export function chances(state: GameState): Chance[] {
  const found = state.enemies.flatMap((enemy) => bossChance(enemy) ?? []);
  // 낙서 상자는 남은 시간 안에 언제든 감싸면 열린다.
  for (const { id, x, y, left } of state.boxes) {
    found.push({ key: `box${id}`, center: { x, y }, radius: BOX.radius, from: 0, until: left });
  }
  // 빈칸은 네 귀퉁이까지 감싸야 한다.
  for (const [index, { x, y }] of blanksLeft(state).entries()) {
    const radius = QUIZ.half * Math.SQRT2;
    const until = state.challenges[0].left;
    found.push({ key: `quiz${index}`, center: { x, y }, radius, from: 0, until });
  }
  // 낱말 카드도 네 귀퉁이까지다. 문제마다 다른 key라 앞 카드를 노리던 것을 잇지 않는다.
  for (const card of wrongCards(state)) {
    const { width, height } = cardSize(card);
    const radius = Math.hypot(width, height) / 2;
    const key = `spelling${card.x},${card.y}`;
    const until = state.challenges[0].left;
    found.push({ key, center: { x: card.x, y: card.y }, radius, from: 0, until });
  }
  if (!state.enemies.some((enemy) => enemy.type === 'spill')) return found;
  for (const { attack, shape, id, x, y, warn, life } of state.hazards) {
    if (attack !== 'puddle' || shape.type !== 'circle') continue;
    const until = warn + life;
    found.push({ key: `puddle${id}`, center: { x, y }, radius: shape.radius, from: 0, until });
  }
  return found;
}

/** 구겨진 뭉치의 돌진이 코앞에서 끝나는 거리(예고선의 길이보다 조금 짧게) */
const BAIT_GAP = 430;
/** 파쇄기 곁을 바짝 도는 거리. 빨아들이기 시작하면 돌던 길이 그대로 고리가 된다. */
const HUG_GAP = 110;

/** 박자를 세던 사람은 늘임표가 오기 이만큼 전에 다가간다(초). */
const SOON = 2.5;

/** 늘임표 · 동그라미가 곧 온다. 다른 고리에 선을 쓰지 않고 다가가 기다린다. */
export function isRestSoon(enemy: Enemy): boolean {
  const next =
    enemy.type === 'metronome'
      ? enemy.memory.hold
      : enemy.type === 'redpen'
        ? enemy.memory.circle
        : Infinity;
  return next < SOON && enemy.wrap?.cooldown === 0;
}

/** 곧 감쌀 수 있는 보스를 기다리기 좋은 거리. 기다릴 것이 없으면 null */
export function waitingGap(enemy: Enemy): number | null {
  if ((enemy.wrap?.cooldown ?? Infinity) > 0) return null;
  if (enemy.type === 'crumple') return BAIT_GAP;
  if (STANDS[enemy.type]) return isRestSoon(enemy) ? HUG_GAP : null;
  return enemy.type === 'shredder' ? HUG_GAP : null;
}
