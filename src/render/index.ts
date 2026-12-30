import { VIEW } from '../data/rules.ts';
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { drawEnemies } from './actors.ts';
import { TINT_TIME, advanceEffects, consumeEvents, createEffects } from './effects.ts';
import type { Effects } from './effects.ts';
import { drawPaper, drawPickups } from './field.ts';
import { drawDangerTop, drawDashFloor, drawHazardFloor } from './hazards.ts';
import { drawBossArrows } from './indicator.ts';
import { drawTrail, drawTrailOver } from './ink.ts';
import { drawLabels } from './labels.ts';
import { drawLoopFloor, drawLoopTop } from './loopfx.ts';
import { COLOR } from './palette.ts';
import { drawParticles } from './particles.ts';
import { drawPlayer } from './player.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { drawShots } from './shots.ts';
import { disc } from './sketch.ts';
import { createSprites, rescaleSprites } from './sprites.ts';
import { drawSwings } from './swings.ts';
import { drawTacks, drawZoneFloor, drawZoneTop } from './zones.ts';

function drawHurt(scene: Scene, strength: number): void {
  if (strength <= 0) return;
  const { pen } = scene;
  const { width, height } = VIEW;
  const edge = pen.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.45,
    width / 2,
    height / 2,
    width * 0.6,
  );
  const peak = scene.settings.reducedEffects ? 0.2 : 0.35;
  edge.addColorStop(0, 'rgba(214, 69, 69, 0)');
  edge.addColorStop(1, `rgba(214, 69, 69, ${peak * strength})`);
  pen.fillStyle = edge;
  pen.fillRect(0, 0, width, height);
}

function drawTint(scene: Scene, left: number): void {
  if (left <= 0) return;
  const { pen } = scene;
  pen.globalAlpha = 0.12 * (left / TINT_TIME);
  pen.fillStyle = COLOR.mine;
  pen.fillRect(0, 0, VIEW.width, VIEW.height);
  pen.globalAlpha = 1;
}

function drawRings(scene: Scene, fx: Effects): void {
  const { pen } = scene;
  for (const ring of fx.rings) {
    const progress = ring.age / ring.total;
    pen.globalAlpha = 1 - progress;
    pen.strokeStyle = ring.color;
    pen.lineWidth = 6 * (1 - progress) + 1;
    disc(pen, ring.x, ring.y, ring.radius * Math.sqrt(progress));
    pen.stroke();
  }
  pen.globalAlpha = 1;
}

/** 아래부터 쌓는다. 위험은 내 연출 위에, 내 자리는 맨 위에. */
function drawLayers(scene: Scene, fx: Effects): void {
  drawPaper(scene);
  drawZoneFloor(scene);
  for (const loop of fx.loops) drawLoopFloor(scene, loop);
  drawPickups(scene);
  drawTrail(scene);
  drawHazardFloor(scene);
  drawDashFloor(scene);
  drawTacks(scene);
  drawEnemies(scene, fx.flashes);
  drawTrailOver(scene);
  drawSwings(scene, fx.swings);
  drawShots(scene);
  drawZoneTop(scene);
  for (const loop of fx.loops) drawLoopTop(scene, loop);
  drawRings(scene, fx);
  drawParticles(scene, fx.particles);
  drawLabels(scene, fx.labels);
  drawDangerTop(scene);
  drawPlayer(scene);
}

function shakeOf(fx: Effects, settings: Settings): number {
  if (!settings.shake) return 0;
  return settings.reducedEffects ? fx.shake * 0.5 : fx.shake;
}

function drawWorld(scene: Scene, fx: Effects): void {
  const { pen, camera } = scene;
  const shake = shakeOf(fx, scene.settings);
  const { sprites } = scene;
  sprites.originX = VIEW.width / 2 - camera.x + Math.sin(fx.clock * 71) * shake;
  sprites.originY = VIEW.height / 2 - camera.y + Math.cos(fx.clock * 83) * shake;
  pen.save();
  pen.translate(sprites.originX, sprites.originY);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  drawLayers(scene, fx);
  pen.restore();
}

/** 상태를 읽어 캔버스에 그린다. 모양은 app/ports.ts의 RenderPort와 맞는다. */
export function createRenderer(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext('2d', { alpha: false });
  if (!pen) throw new Error('이 브라우저에서는 캔버스를 쓸 수 없다.');
  const sprites = createSprites();
  let fx = createEffects();
  return {
    /** scale: 논리 1px이 실제 화면의 몇 픽셀인지 */
    resize(scale: number): void {
      canvas.width = Math.round(VIEW.width * scale);
      canvas.height = Math.round(VIEW.height * scale);
      rescaleSprites(sprites, scale);
    },
    reset(): void {
      fx = createEffects();
    },
    consume(events: readonly GameEvent[], state: Readonly<GameState>, settings: Settings): void {
      consumeEvents(fx, events, state, settings);
    },
    advance(dt: number): void {
      advanceEffects(fx, dt);
    },
    /** 올가미 연출이 돌고 있다. 이때 카드를 띄우면 무엇을 지웠는지 가린다. */
    isBusy(): boolean {
      return fx.loops.some((loop) => loop.kills > 0);
    },
    draw(state: Readonly<GameState>, alpha: number, settings: Settings): void {
      const camera = between(state.player, alpha);
      const scene: Scene = { pen, sprites, state, settings, alpha, clock: fx.clock, camera };
      pen.setTransform(sprites.scale, 0, 0, sprites.scale, 0, 0);
      pen.fillStyle = COLOR.paper;
      pen.fillRect(0, 0, VIEW.width, VIEW.height);
      drawWorld(scene, fx);
      drawTint(scene, fx.tint);
      drawHurt(scene, fx.hurt);
      drawBossArrows(scene);
    },
  };
}
