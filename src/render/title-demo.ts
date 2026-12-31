/** 제목 화면의 그림: 점이 낙서 몇 개를 선으로 감싸 지우는 짧은 반복. 전장의 그림을 그대로 쓴다. */
import type { Settings } from '../data/settings.ts';
import { createRun } from '../sim/index.ts';
import type { FoeId, GameState, Point } from '../sim/types.ts';
import { advanceEffects, createEffects } from './effects.ts';
import type { Effects } from './effects.ts';
import { drawFoe } from './enemies.ts';
import { inkOf } from './ink.ts';
import { createLoopFx, drawLoopFloor, drawLoopTop } from './loop-effect.ts';
import type { Ghost } from './loop-effect.ts';
import { drawParticles } from './particles.ts';
import { drawDot } from './player.ts';
import type { Scene } from './scene.ts';
import { TURN } from './sketch.ts';
import { createSprites, rescaleSprites } from './sprites.ts';
import { drawTrail } from './trail.ts';

/** 논리 화면에서 차지하는 크기 */
const WIDTH = 440;
const HEIGHT = 210;
/** 전장보다 조금 크게 보인다. */
const ZOOM = 1.3;

/** 낙서가 떠오르는 시간, 선을 긋기 시작하고 닫는 때, 다시 시작하는 때(초) */
const APPEAR = 0.5;
const START = 0.7;
const CLOSE = 3.1;
const REPEAT = 5;
/** 멈춘 한 장으로 보일 때: 고리가 거의 닫혔다. */
const STILL = 2.65;

const STEPS = 90;
/** 닫힌 고리의 점 수. 촘촘하면 손으로 덧그은 테두리가 삐죽해진다. */
const LOOP_STEPS = 32;
/** 길의 대략의 길이(px) */
const PATH_LENGTH = 500;
const DOODLES: readonly { enemy: FoeId; x: number; y: number; radius: number; angle: number }[] = [
  { enemy: 'dust', x: -46, y: -8, radius: 13, angle: 0 },
  { enemy: 'bug', x: 6, y: 17, radius: 11, angle: -0.4 },
  { enemy: 'blot', x: 46, y: -9, radius: 14, angle: Math.PI },
];

/** 왼쪽에서 떠나 한 바퀴 돌아오는 길. 손으로 그은 듯 조금 찌그러졌다. */
function pathAt(ratio: number): Point {
  const angle = Math.PI + ratio * TURN;
  const wobble = 1 + 0.05 * Math.sin(angle * 3);
  return { x: Math.cos(angle) * 104 * wobble, y: Math.sin(angle) * 50 * wobble };
}

/** 서서히 떠나고 서서히 멈춘다. */
function drawnRatio(time: number): number {
  const ratio = Math.min(1, Math.max(0, (time - START) / (CLOSE - START)));
  return ratio * ratio * (3 - 2 * ratio);
}

function doodles(): Ghost[] {
  return DOODLES.map((item, seed) => ({ ...item, seed, wiped: false }));
}

/** 그 시각의 점과 선 */
function pose(state: GameState, time: number): void {
  const ratio = time < CLOSE ? drawnRatio(time) : 0;
  const count = Math.floor(ratio * STEPS);
  const head = pathAt(ratio);
  const next = pathAt(ratio + 0.01);
  const gap = Math.hypot(next.x - head.x, next.y - head.y);
  const points = Array.from({ length: count + 1 }, (_, index) => pathAt(index / STEPS));
  Object.assign(state.player, { ...head, px: head.x, py: head.y });
  state.player.facing = { x: (next.x - head.x) / gap, y: (next.y - head.y) / gap };
  state.trail.points = [...points, head];
  state.trail.length = ratio * PATH_LENGTH;
}

export function createTitleDemo() {
  const canvas = document.createElement('canvas');
  canvas.className = 'title-demo';
  canvas.style.width = `${WIDTH}px`;
  canvas.style.height = `${HEIGHT}px`;
  const pen = canvas.getContext('2d');
  const sprites = createSprites();
  const state = createRun({ seed: 1, characterId: 'clerk', meta: {} });
  let fx: Effects = createEffects();
  let time = 0;
  let settings: Readonly<Settings> | null = null;

  function draw(): void {
    if (!pen || !settings) return;
    const { scale } = sprites;
    sprites.originX = WIDTH / ZOOM / 2;
    sprites.originY = HEIGHT / ZOOM / 2;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.setTransform(scale, 0, 0, scale, sprites.originX * scale, sprites.originY * scale);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    const ink = inkOf(settings.ink);
    const camera = { x: 0, y: 0 };
    const scene: Scene = { pen, sprites, state, settings, alpha: 1, clock: fx.clock, ink, camera };
    pose(state, time);
    for (const loop of fx.loops) drawLoopFloor(scene, loop);
    drawTrail(scene);
    if (time < CLOSE) {
      pen.globalAlpha = Math.min(1, time / APPEAR);
      for (const item of doodles()) drawFoe(scene, item.enemy, item, item.seed);
      pen.globalAlpha = 1;
    }
    for (const loop of fx.loops) drawLoopTop(scene, loop);
    drawParticles(scene, fx.particles);
    drawDot(scene, state.player);
  }

  return {
    resize(scale: number): void {
      canvas.width = Math.round(WIDTH * scale);
      canvas.height = Math.round(HEIGHT * scale);
      rescaleSprites(sprites, scale * ZOOM);
      draw();
    },
    /** 처음부터 다시 시작한다. '이펙트 줄이기'면 멈춘 한 장이다. */
    open(next: Readonly<Settings>): HTMLElement {
      settings = next;
      fx = createEffects();
      time = next.reducedEffects ? STILL : 0;
      draw();
      return canvas;
    },
    /** 제목 화면이 보이는 동안에만 부른다. */
    advance(dt: number): void {
      if (!settings || settings.reducedEffects) return;
      const before = time;
      time += dt;
      advanceEffects(fx, dt);
      if (before < CLOSE && time >= CLOSE) {
        const points = Array.from({ length: LOOP_STEPS }, (_, index) => pathAt(index / LOOP_STEPS));
        fx.loops.push(createLoopFx(points, doodles(), inkOf(settings.ink)));
      }
      if (time >= REPEAT) time = 0;
      draw();
    },
  };
}
