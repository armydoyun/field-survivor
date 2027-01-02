/** 돌고 있는 연출의 상태(가루 · 글자 · 흔들림 등)와 시간에 따른 진행. */
import { advanceExits } from './boss-exit.ts';
import type { Exit } from './boss-exit.ts';
import { advanceOpened } from './doodle-box.ts';
import type { Opened } from './doodle-box.ts';
import { advanceLabels } from './float-text.ts';
import type { Label } from './float-text.ts';
import { advanceGoalMark, createGoalMark } from './goal-mark.ts';
import type { GoalMark } from './goal-mark.ts';
import { advanceHabits } from './habit-marks.ts';
import type { HabitMark } from './habit-marks.ts';
import { LOOP_ERASED, LOOP_FX_TIME, advanceLoopFx } from './loop-effect.ts';
import type { LoopFx } from './loop-effect.ts';
import { DAB_HOLD } from './paint-pool.ts';
import { PAINT_HOLD, RUB_HOLD, createWears } from './wear-timing.ts';
import type { Wears } from './wear-timing.ts';
import { advanceInkMarks } from './manuscript-marks.ts';
import type { InkMark } from './manuscript-marks.ts';
import { advanceResidues, createResidue } from './loop-residue.ts';
import type { Residue } from './loop-residue.ts';
import { advanceParticles } from './particles.ts';
import type { Particle } from './particles.ts';
import { advanceShoveMarks } from './shove-marks.ts';
import type { ShoveMark } from './shove-marks.ts';
import { SWING_TIME } from './swings.ts';
import type { Swing } from './swings.ts';
import { advanceWhiteout } from './whiteout.ts';
import type { Whiteout } from './whiteout.ts';
import { advanceSolved } from './quiz-marks.ts';
import type { Solved } from './quiz-marks.ts';

/** 한 번 퍼지는 고리(레벨업, 보스) */
export interface Ring {
  x: number;
  y: number;
  radius: number;
  color: string;
  age: number;
  total: number;
  /** 밖에서 안으로 오므라든다(적의 예고). */
  inward?: boolean;
}

/** (x, y)에서 angle 쪽으로 뻗은 번쩍임(칼날) */
export interface Slash {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  color: string;
  age: number;
  total: number;
}

const HURT_TIME = 0.35;
/** 규칙과 무관한 화면 연출의 상태. 실제 시간으로 흐른다. */
export interface Effects {
  clock: number;
  particles: Particle[];
  labels: Label[];
  loops: LoopFx[];
  /** 큰 고리가 밀쳐 낸 적의 바람 획 */
  shoves: ShoveMark[];
  /** 지운 자국. 오래된 것부터 */
  residues: Residue[];
  swings: Swing[];
  rings: Ring[];
  /** 벗겨진 괄호 · 터진 자리의 얼룩 */
  inkMarks: InkMark[];
  slashes: Slash[];
  /** 지워지는 중인 보스 */
  exits: Exit[];
  /** 버릇이 남긴 둘레(반듯! · 정숙) */
  habits: HabitMark[];
  /** 열린 낙서 상자 */
  opened: Opened[];
  /** 훑고 지나가는 중인 수정액 */
  whiteout: Whiteout | null;
  /** 다 채운 빈칸 문제의 잔상 */
  solved: Solved | null;
  /** 방금 맞은 적 id → 남은 번쩍임 시간 */
  flashes: Map<number, number>;
  /** 형광펜에 칠해진 적. 실제 시간이 아니라 판의 시계로 센다. */
  paints: Wears;
  /** 지우개에 문질리는 적 */
  rubs: Wears;
  /** 물감이 묻은 적 */
  dabs: Wears;
  /** 다친 뒤 남은 시간 비율(1 → 0) */
  hurt: number;
  /** 남은 흔들림 크기(px) */
  shake: number;
  goal: GoalMark;
}

export function createEffects(): Effects {
  return {
    clock: 0,
    particles: [],
    labels: [],
    loops: [],
    shoves: [],
    residues: [],
    swings: [],
    rings: [],
    inkMarks: [],
    slashes: [],
    exits: [],
    habits: [],
    opened: [],
    whiteout: null,
    solved: null,
    flashes: new Map(),
    paints: createWears(PAINT_HOLD),
    rubs: createWears(RUB_HOLD),
    dabs: createWears(DAB_HOLD),
    hurt: 0,
    shake: 0,
    goal: createGoalMark(),
  };
}

/** 지우개가 다 지나간 고리는 자국을 남긴다. 아직 덮여 있는 흰 바탕이 걷히며 드러난다. */
function advanceLoops(fx: Effects, dt: number): void {
  fx.residues = advanceResidues(fx.residues, dt);
  for (const loop of fx.loops) {
    const before = loop.age;
    advanceLoopFx(loop, dt, fx.particles);
    if (before >= LOOP_ERASED || loop.age < LOOP_ERASED) continue;
    if (loop.calm || loop.light || loop.kills === 0) continue;
    fx.residues.push(createResidue(loop.points, loop.ghosts));
  }
  fx.loops = fx.loops.filter((loop) => loop.age < LOOP_FX_TIME);
}

export function advanceEffects(fx: Effects, dt: number): void {
  fx.clock += dt;
  fx.particles = advanceParticles(fx.particles, dt);
  fx.labels = advanceLabels(fx.labels, dt);
  advanceLoops(fx, dt);
  fx.shoves = advanceShoveMarks(fx.shoves, dt);
  fx.exits = advanceExits(fx.exits, dt);
  fx.habits = advanceHabits(fx.habits, dt);
  fx.opened = advanceOpened(fx.opened, dt);
  fx.whiteout = advanceWhiteout(fx.whiteout, dt);
  fx.solved = advanceSolved(fx.solved, dt);
  for (const swing of fx.swings) swing.age += dt;
  fx.swings = fx.swings.filter((swing) => swing.age < SWING_TIME);
  fx.inkMarks = advanceInkMarks(fx.inkMarks, dt);
  for (const ring of fx.rings) ring.age += dt;
  fx.rings = fx.rings.filter((ring) => ring.age < ring.total);
  for (const slash of fx.slashes) slash.age += dt;
  fx.slashes = fx.slashes.filter((slash) => slash.age < slash.total);
  for (const [id, left] of fx.flashes) {
    if (left <= dt) fx.flashes.delete(id);
    else fx.flashes.set(id, left - dt);
  }
  fx.hurt = Math.max(0, fx.hurt - dt / HURT_TIME);
  advanceGoalMark(fx.goal, dt);
  fx.shake *= Math.exp(-13 * dt);
}
