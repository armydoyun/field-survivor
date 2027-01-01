/** 화면(DOM)의 버튼 · 카드 · 선택지에 입히는 펜 그림의 입구. ui는 자리와 크기만 알려 준다. */
import { GRAIN_TILE, grainUrl } from '../paper-grain.ts';
import { createRedraws } from '../redraws.ts';
import type { Pen } from '../sketch.ts';
import { paintFocus, paintFrame } from './frame.ts';
import { paintGauge, paintHatch } from './gauge.ts';
import { paintLettering } from './lettering.ts';
import {
  paintBar,
  paintDot,
  paintHollow,
  paintPip,
  paintPipFull,
  paintRing,
  paintWash,
} from './marks.ts';
import { createReuse } from './reuse.ts';
import { paintBlank, paintStamp } from './stamp.ts';

/**
 * frame 두 번 덧그은 테 · filled 진하게 칠한 면과 테 · bold 굵은 겹테 · faint 잠긴 것의 흐린 테
 * focus 초점 · ring 고른 것의 동그라미 · dot 색 점 · bar 음량 막대
 * wash 고른 줄의 옅은 칠 · pip 빈 레벨 점 · pip-full 찬 레벨 점 · hollow 잠긴 색 점 · stamp 찍힌 도장 · blank 아직 안 찍힌 자리 · gauge 띠의 테 · hatch 띠의 속 · title 제목의 글자
 */
export type Shape =
  | 'frame'
  | 'filled'
  | 'bold'
  | 'faint'
  | 'focus'
  | 'ring'
  | 'dot'
  | 'bar'
  | 'stamp'
  | 'blank'
  | 'gauge'
  | 'hatch'
  | 'title'
  | 'wash'
  | 'pip'
  | 'pip-full'
  | 'hollow';

export interface Drawing {
  shape: Shape;
  /** 입힐 요소의 크기(논리 px) */
  width: number;
  height: number;
  color: string;
  /** 같은 크기라도 저마다 다른 결 */
  seed: number;
  /** 흔들리는 그림의 몇 번째 장인지(0부터). 없으면 첫 장 */
  frame?: number;
  /** title이 쓸 글. font는 CSS의 표기, spacing은 글자 사이(px) */
  lettering?: { text: string; font: string; spacing: number };
}

/** 요소 밖으로 삐져나온 획을 담는 둘레(px). 네 변이 같아 그림은 언제나 요소의 한가운데에 온다. */
const MARGIN = 12;

/** 여기 없는 모양은 모두 네모 테다. */
const PAINTERS: Partial<Record<Shape, (pen: Pen, drawing: Drawing, scale: number) => void>> = {
  focus: paintFocus,
  ring: paintRing,
  dot: paintDot,
  bar: paintBar,
  stamp: paintStamp,
  blank: paintBlank,
  gauge: paintGauge,
  hatch: paintHatch,
  title: paintLettering,
  wash: paintWash,
  pip: paintPip,
  'pip-full': paintPipFull,
  hollow: paintHollow,
};

function paintShape(pen: Pen, drawing: Drawing, scale: number): void {
  pen.fillStyle = drawing.color;
  pen.strokeStyle = drawing.color;
  (PAINTERS[drawing.shape] ?? paintFrame)(pen, drawing, scale);
}

/** 캔버스의 크기와 자리를 그 그림에 맞춘다. 그린 것은 지워진다. */
function fit(canvas: HTMLCanvasElement, { width, height }: Drawing, scale: number): void {
  canvas.width = Math.ceil((width + MARGIN * 2) * scale);
  canvas.height = Math.ceil((height + MARGIN * 2) * scale);
  Object.assign(canvas.style, {
    width: `${canvas.width / scale}px`,
    height: `${canvas.height / scale}px`,
    left: `${-MARGIN}px`,
    top: `${-MARGIN}px`,
  });
}

function paint(canvas: HTMLCanvasElement, drawing: Drawing, scale: number): void {
  fit(canvas, drawing, scale);
  const pen = canvas.getContext('2d');
  if (!pen) return;
  pen.setTransform(scale, 0, 0, scale, MARGIN * scale, MARGIN * scale);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  paintShape(pen, drawing, scale);
}

/** 그림을 정하는 것 모두. 제목의 글자는 seed를 읽지 않고 글 · 글꼴 · 글자 사이를 읽는다. */
function keyOf(drawing: Drawing, scale: number): string {
  const { shape, width, height, color, seed, frame = 0, lettering } = drawing;
  const own = lettering && shape === 'title';
  const what = own ? [lettering.text, lettering.font, lettering.spacing] : [seed];
  return JSON.stringify([shape, width, height, color, frame, scale, ...what]);
}

/** 글꼴이 오기 전에 예비 글꼴로 그은 글자는 남기지 않는다. 화면을 다시 만들면 새로 긋는다. */
function keepable({ shape, lettering }: Drawing): boolean {
  if (shape !== 'title' || !lettering) return true;
  return document.fonts?.check(lettering.font, lettering.text) ?? true;
}

export function createChrome() {
  const reuse = createReuse();
  const paintOrCopy = (canvas: HTMLCanvasElement, drawing: Drawing, scale: number) => {
    if (!keepable(drawing)) {
      reuse.forget(canvas);
      return paint(canvas, drawing, scale);
    }
    const key = keyOf(drawing, scale);
    const same = reuse.find(key);
    if (same && same !== canvas) {
      fit(canvas, drawing, scale);
      canvas.getContext('2d')?.drawImage(same, 0, 0);
    } else paint(canvas, drawing, scale);
    reuse.keep(key, canvas);
  };
  const redraws = createRedraws<Drawing>(paintOrCopy);
  const resize = (scale: number) => {
    reuse.rescale(scale);
    redraws.resize(scale);
  };
  return { resize, draw: redraws.draw, grain: { url: grainUrl(), size: GRAIN_TILE } };
}
