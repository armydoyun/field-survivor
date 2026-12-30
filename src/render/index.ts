import { VIEW } from '../data/rules.ts';
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { drawEnemies, drawPlayer } from './actors.ts';
import { SWING_TIME, advanceEffects, consumeEvents, createEffects } from './effects.ts';
import type { Effects, Swing } from './effects.ts';
import { drawHazards, drawPaper, drawPickups, drawShots, drawZones } from './field.ts';
import { drawTrail } from './ink.ts';
import { drawLoopFloor, drawLoopTop } from './loopfx.ts';
import { COLOR } from './palette.ts';
import { drawLabels, drawParticles } from './particles.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { createSprites, rescaleSprites } from './sprites.ts';

/** 휘두르는 자. 지나간 부채꼴이 옅게 남는다. */
function drawSwing(scene: Scene, swing: Swing): void {
  const { pen } = scene;
  const ratio = Math.min(1, swing.age / (SWING_TIME * 0.7));
  const start = swing.angle - swing.arc / 2;
  const now = start + swing.arc * ratio;
  pen.save();
  pen.translate(scene.camera.x, scene.camera.y);
  pen.globalAlpha = 0.28 * (1 - swing.age / SWING_TIME) + 0.05;
  pen.fillStyle = COLOR.mine;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.arc(0, 0, swing.radius, start, now);
  pen.closePath();
  pen.fill();
  pen.globalAlpha = 1;
  pen.rotate(now);
  pen.fillStyle = COLOR.paperBright;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.rect(12, -6, swing.radius - 12, 12);
  pen.fill();
  pen.stroke();
  pen.beginPath();
  for (let mark = 18; mark < swing.radius; mark += 8) {
    pen.moveTo(mark, -6);
    pen.lineTo(mark, -1);
  }
  pen.stroke();
  pen.restore();
}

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
  edge.addColorStop(0, 'rgba(214, 69, 69, 0)');
  edge.addColorStop(1, `rgba(214, 69, 69, ${0.35 * strength})`);
  pen.fillStyle = edge;
  pen.fillRect(0, 0, width, height);
}

function drawWorld(scene: Scene, fx: Effects): void {
  const { pen, camera } = scene;
  const shake = scene.settings.shake ? fx.shake : 0;
  pen.save();
  pen.translate(
    VIEW.width / 2 - camera.x + Math.sin(fx.clock * 71) * shake,
    VIEW.height / 2 - camera.y + Math.cos(fx.clock * 83) * shake,
  );
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  drawPaper(scene);
  drawZones(scene);
  for (const loop of fx.loops) drawLoopFloor(scene, loop);
  drawPickups(scene);
  drawTrail(scene);
  drawHazards(scene);
  drawEnemies(scene, fx.flashes);
  drawShots(scene);
  for (const swing of fx.swings) drawSwing(scene, swing);
  for (const loop of fx.loops) drawLoopTop(scene, loop);
  drawParticles(scene, fx.particles);
  drawLabels(scene, fx.labels);
  // 어떤 연출도 내 위치를 가리지 않는다.
  drawPlayer(scene);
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
      drawHurt(scene, fx.hurt);
    },
  };
}
