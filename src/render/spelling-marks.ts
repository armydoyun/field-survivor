/** 맞춤법의 낱말 카드: 원고지 칸에 한 글자씩 쓴 두 장(UPDATE-11.md 5절). 어느 쪽이 틀렸는지는 똑같이 그린다. */
import { SPELLING } from '../data/events.ts';
import { cardSize } from '../sim/index.ts';
import type { Challenge, Point, WordCard } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR, penFont } from './palette.ts';
import { traceStroke, wobbledLine } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

const CELL = SPELLING.cell;
const FADE_IN = 0.35;
const FADE_OUT = 0.5;
const FONT = 31;

function paintCard(pen: Pen, word: string, frame: number): void {
  const { width, height } = cardSize({ word });
  const [x, y] = [width / 2, height / 2];
  pen.fillStyle = COLOR.paperBright;
  pen.fillRect(-x, -y, width, height);
  const edge = (from: Point, to: Point, thick: number): void => {
    pen.beginPath();
    traceStroke(pen, wobbledLine(from, to, frame), thick);
    pen.fill();
  };
  pen.fillStyle = COLOR.ink;
  for (const side of [-y, y]) edge({ x: -x, y: side }, { x, y: side }, 3.5);
  for (const side of [-x, x]) edge({ x: side, y: -y }, { x: side, y }, 3.5);
  for (let at = CELL - x; at < x; at += CELL) edge({ x: at, y: -y }, { x: at, y }, 2);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = `700 ${FONT}px ${penFont(frame)}`;
  [...word].forEach((letter, index) => {
    pen.fillText(letter, (index + 0.5) * CELL - x, 2);
  });
}

function drawCard(scene: Scene, card: WordCard): void {
  const { width } = cardSize(card);
  if (!isVisible(scene, card, width)) return;
  const { pen } = scene;
  const frame = boilFrame(scene);
  pen.save();
  pen.translate(card.x, card.y);
  stamp(pen, scene.sprites, {
    key: `spelling:${card.word}`,
    size: width + 14,
    bend: bendOf(CELL / 2) / 3,
    boil: { frame, reach: CELL / 2 },
    paint: (brush) => paintCard(brush, card.word, frame),
  });
  pen.restore();
}

function spellingOf(challenges: readonly Challenge[]) {
  return challenges.find((item) => item.kind === 'spelling');
}

/** 감쌀 카드 두 장의 자리. 화면 밖이면 화살표가 가리킨다. 한쪽만 가리키면 답이 보인다. */
export function openCards({ state }: Scene): Point[] {
  return spellingOf(state.challenges)?.cards ?? [];
}

export function drawSpelling(scene: Scene): void {
  const game = spellingOf(scene.state.challenges);
  if (!game) return;
  const { pen } = scene;
  pen.save();
  pen.globalAlpha = Math.min(1, (SPELLING.time - game.left) / FADE_IN, game.left / FADE_OUT);
  for (const card of game.cards) drawCard(scene, card);
  pen.restore();
}
