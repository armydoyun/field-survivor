/** 형광펜을 칠한 큰 글: 나타난 보스의 이름과 '다 지웠다!' */
import { boilFrame } from './boil.ts';
import { drawHighlight } from './highlighter.ts';
import { COLOR, penFont } from './palette.ts';
import type { Scene } from './scene.ts';

const SIZE = 30;

export interface Banner {
  x: number;
  y: number;
  text: string;
  /** 형광펜을 그은 비율(0 ~ 1) */
  drawn: number;
  alpha: number;
}

export function drawBanner(scene: Scene, { x, y, text, drawn, alpha }: Banner): void {
  if (alpha <= 0) return;
  const { pen } = scene;
  pen.save();
  pen.globalAlpha = alpha;
  pen.translate(x, y);
  pen.font = `700 ${SIZE}px ${penFont(boilFrame(scene))}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const half = pen.measureText(text).width / 2 + SIZE * 0.4;
  pen.save();
  pen.translate(-half, SIZE * 0.16);
  pen.rotate(-0.02);
  drawHighlight(pen, { length: half * 2, width: SIZE * 0.8, drawn, alpha: 0.8, seed: SIZE });
  pen.restore();
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 6;
  pen.strokeText(text, 0, 0);
  pen.fillStyle = COLOR.ink;
  pen.fillText(text, 0, 0);
  pen.restore();
}
