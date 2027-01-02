/** render의 입구. 무엇을 어떤 순서로 겹쳐 그리는지 정한다. */
import { VIEW } from '../data/rules.ts';
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState, Point } from '../sim/types.ts';
import { drawBeatRing } from './beat-ring.ts';
import { drawBossArrows, drawMineArrows } from './boss-arrows.ts';
import { drawBossNames } from './boss-entrance.ts';
import { drawBossExits, drawExitWords } from './boss-exit.ts';
import { drawBoxes, drawOpened } from './doodle-box.ts';
import { drawDashFloor } from './dash-warning.ts';
import { drawEchoHints } from './echo-hint.ts';
import { consumeEvents } from './effect-events.ts';
import { advanceEffects, createEffects } from './effects.ts';
import type { Effects } from './effects.ts';
import { drawEnemies } from './enemies.ts';
import { drawShoveMarks } from './shove-marks.ts';
import { drawInkMarks } from './manuscript-marks.ts';
import { drawLabels } from './float-text.ts';
import { drawForewarn, drawForewarnArrows } from './forewarn.ts';
import { aimGoalMark, drawGoalMark } from './goal-mark.ts';
import { drawHabits } from './habit-rings.ts';
import { drawDangerTop, drawHazardFloor } from './hazards.ts';
import { drawLoopFloor, drawLoopTop } from './loop-effect.ts';
import { drawResidue } from './loop-residue.ts';
import { inkOf } from './ink.ts';
import { drawHurt } from './overlays.ts';
import { drawPools } from './paint-pool.ts';
import { drawRings } from './rings.ts';
import { drawPaper } from './paper.ts';
import { drawParticles } from './particles.ts';
import { drawPickups } from './pickups.ts';
import { drawPlayer } from './player.ts';
import { drawPracticeMarks } from './practice-marks.ts';
import { drawQuiz, openBlanks } from './quiz-marks.ts';
import { between } from './scene.ts';
import type { Scene } from './scene.ts';
import { drawShots } from './shots.ts';
import { drawSpelling, openCards } from './spelling-marks.ts';
import { createSprites, rescaleSprites } from './sprites.ts';
import { drawStaffMarks } from './staff-marks.ts';
import { drawSwings } from './swings.ts';
import { drawTrail, drawTrailOver } from './trail.ts';
import { drawWhiteout } from './whiteout.ts';
import { drawWrapMarks } from './wrap-marks.ts';
import { drawTacks, drawZoneFloor, drawZoneTop } from './zones.ts';

/** 아래부터 쌓는다. 위험은 내 연출 위에, 내 자리는 맨 위에. */
function drawLayers(scene: Scene, fx: Effects): void {
  drawPaper(scene);
  if (!scene.settings.reducedEffects) {
    for (const residue of fx.residues) drawResidue(scene, residue);
  }
  drawZoneFloor(scene);
  for (const loop of fx.loops) drawLoopFloor(scene, loop);
  drawPools(scene);
  drawEchoHints(scene);
  drawGoalMark(scene, fx.goal);
  drawQuiz(scene, fx.solved);
  drawPracticeMarks(scene);
  drawSpelling(scene);
  drawBoxes(scene);
  drawOpened(scene, fx.opened);
  drawPickups(scene);
  drawForewarn(scene);
  drawTrail(scene);
  drawHazardFloor(scene);
  drawDashFloor(scene);
  drawTacks(scene);
  drawStaffMarks(scene);
  drawEnemies(scene, fx);
  drawInkMarks(scene, fx.inkMarks);
  drawTrailOver(scene);
  drawSwings(scene, fx.swings);
  drawShots(scene);
  drawZoneTop(scene);
  for (const loop of fx.loops) drawLoopTop(scene, loop);
  drawShoveMarks(scene, fx.shoves);
  // 올가미의 지우개가 덮지 않게 그 위에 그린다.
  drawBossExits(scene, fx.exits);
  drawHabits(scene, fx.habits);
  drawWrapMarks(scene);
  drawRings(scene, fx);
  // 위험 예고와 내 점은 덮지 않는다.
  drawWhiteout(scene, fx.whiteout);
  drawParticles(scene, fx.particles);
  drawLabels(scene, fx.labels);
  drawBossNames(scene);
  drawExitWords(scene, fx.exits);
  drawBeatRing(scene);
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
    /** goal: 짧게 눌러 정한 목적지(세계 좌표) */
    draw(
      state: Readonly<GameState>,
      alpha: number,
      settings: Settings,
      goal: Readonly<Point> | null = null,
    ): void {
      aimGoalMark(fx.goal, goal);
      const camera = between(state.player, alpha);
      const ink = inkOf(settings.ink);
      const scene: Scene = { pen, sprites, state, settings, alpha, clock: fx.clock, ink, camera };
      pen.setTransform(sprites.scale, 0, 0, sprites.scale, 0, 0);
      drawWorld(scene, fx);
      drawHurt(scene, fx.hurt);
      drawBossArrows(scene);
      drawForewarnArrows(scene);
      const targets = [...state.boxes, ...openBlanks(scene), ...openCards(scene)];
      drawMineArrows(scene, targets);
    },
  };
}
