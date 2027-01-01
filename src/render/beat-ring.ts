/** 박자 맞추기: 박마다 내 점으로 좁아지는 고리. 겹치는 순간이 박이다. */
import { BEAT, TICK } from '../data/rules.ts';
import { boilFrame } from './boil.ts';
import { COLOR, penFont } from './palette.ts';
import { traceRing } from './pen-shapes.ts';
import type { Scene } from './scene.ts';

/** 겹치는 곳의 반지름과 고리가 나타나는 곳의 반지름(px) */
const AIM = 24;
const FROM = 84;
/** 새 고리는 이만큼(박의 비율) 동안 옅게 떠오른다. */
const APPEAR = 0.3;
const NOTE = '♪';

function ring(scene: Scene, radius: number, width: number, alpha: number): void {
  const { pen } = scene;
  pen.globalAlpha = alpha;
  pen.beginPath();
  traceRing(pen, radius, { dash: 0, gap: 0, width, frame: boilFrame(scene) });
  pen.fill();
}

export function drawBeatRing(scene: Scene): void {
  const { pen, state, camera, alpha } = scene;
  if (!state.challenges.some((item) => item.kind === 'beat')) return;
  const time = state.time - TICK * (1 - alpha);
  const phase = (time / BEAT) % 1;
  const radius = AIM + (FROM - AIM) * (1 - phase);
  const shown = Math.min(1, phase / APPEAR);
  pen.save();
  pen.translate(camera.x, camera.y);
  pen.fillStyle = COLOR.beat;
  ring(scene, AIM, 2, 0.5);
  ring(scene, radius, 3, 0.85 * shown);
  if (!scene.settings.reducedEffects) {
    pen.globalAlpha = 0.7 * shown;
    pen.font = `700 20px ${penFont(boilFrame(scene))}`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    for (const turn of [-0.7, 2.44]) {
      pen.fillText(NOTE, Math.cos(turn) * (radius + 12), Math.sin(turn) * (radius + 12));
    }
  }
  pen.restore();
}
