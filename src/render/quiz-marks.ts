/** 빈칸 문제: 바닥의 점선 칸과 채운 동그라미, 다 채운 뒤의 잔상. */
import { QUIZ } from '../data/events.ts';
import type { Challenge, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR, penFont } from './palette.ts';
import { traceDashes, traceStroke, wobbledLine } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

const HALF = QUIZ.half;
const FADE_IN = 0.35;
const FADE_OUT = 0.5;
/** 다 채운 칸이 남아 있는 시간과 사라지기 시작하는 때(초) */
const SOLVED = 1.4;
const SOLVED_FADE = 0.5;

export interface Solved {
  age: number;
  blanks: readonly Point[];
}

export function advanceSolved(solved: Solved | null, dt: number): Solved | null {
  if (!solved) return null;
  solved.age += dt;
  return solved.age < SOLVED ? solved : null;
}

function edges(frame: number): Point[] {
  const corners = [
    { x: -HALF, y: -HALF },
    { x: HALF, y: -HALF },
    { x: HALF, y: HALF },
    { x: -HALF, y: HALF },
  ];
  return corners.flatMap((from, index) => wobbledLine(from, corners[(index + 1) % 4], frame));
}

function paintBlank(pen: Pen, number: number, done: boolean): void {
  pen.fillStyle = done ? COLOR.mineWash : COLOR.paperBright;
  pen.globalAlpha = done ? 0.75 : 0.55;
  pen.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
  pen.globalAlpha = 1;
  pen.fillStyle = COLOR.mine;
  pen.beginPath();
  if (done) traceStroke(pen, [...edges(0), { x: -HALF, y: -HALF }], 3.5);
  else traceDashes(pen, [...edges(0), { x: -HALF, y: -HALF }], { width: 3, dash: 11, gap: 8 });
  pen.fill();
  pen.textAlign = 'left';
  pen.textBaseline = 'top';
  pen.font = `700 16px ${penFont(0)}`;
  pen.fillText(`(${number})`, -HALF + 7, -HALF + 6);
  if (done) {
    pen.strokeStyle = COLOR.mine;
    pen.lineWidth = 5;
    wobblyCircle(pen, 25, 0.07, number * 7);
    pen.stroke();
    return;
  }
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.globalAlpha = 0.4;
  pen.font = `700 34px ${penFont(0)}`;
  pen.fillText('?', 0, 4);
  pen.globalAlpha = 1;
}

function drawBlank(scene: Scene, at: Point, number: number, done: boolean): void {
  if (!isVisible(scene, at, HALF * 2)) return;
  const { pen } = scene;
  pen.save();
  pen.translate(at.x, at.y);
  stamp(pen, scene.sprites, {
    key: `quiz:${number}:${done}`,
    size: HALF * 2 + 14,
    bend: bendOf(HALF) / 3,
    boil: { frame: boilFrame(scene), reach: HALF },
    paint: (brush) => paintBlank(brush, number, done),
  });
  pen.restore();
}

function quizOf(challenges: readonly Challenge[]) {
  return challenges.find((item) => item.kind === 'quiz');
}

/** 아직 못 채운 칸의 자리. 화면 밖이면 화살표가 가리킨다. */
export function openBlanks({ state }: Scene): Point[] {
  return quizOf(state.challenges)?.blanks.filter((blank) => !blank.done) ?? [];
}

export function drawQuiz(scene: Scene, solved: Solved | null): void {
  const { pen } = scene;
  const quiz = quizOf(scene.state.challenges);
  if (quiz) {
    pen.save();
    pen.globalAlpha = Math.min(1, (QUIZ.time - quiz.left) / FADE_IN, quiz.left / FADE_OUT);
    for (const [index, blank] of quiz.blanks.entries()) {
      drawBlank(scene, blank, index + 1, blank.done);
    }
    pen.restore();
  }
  if (!solved) return;
  pen.save();
  pen.globalAlpha = Math.min(1, (SOLVED - solved.age) / SOLVED_FADE);
  for (const [index, blank] of solved.blanks.entries()) drawBlank(scene, blank, index + 1, true);
  pen.restore();
}
