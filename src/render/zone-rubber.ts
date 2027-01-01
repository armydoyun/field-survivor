/** 무기 지우개와 그 가루의 그림. 올가미가 닫힐 때의 파란 지우개(loop-eraser.ts)와 다른 흰 고무 · 남색 띠다. */
import type { Branch, Zone } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { CRUMB_LINE, paintCrumb } from './eraser-crumb.ts';
import { grain } from './grain.ts';
import { traceSketchRing, traceStroke } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { jitter, TURN } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 문지르는 박자(번/초)와 좌우 폭(반경의 배수), 기운 각 */
const RUBS = 3.5;
const SWING = 0.4;
const TILT = -0.3;
/** 사라지기 전에 옅어지는 시간 */
const FADE = 0.12;
const DUST_FADE = 0.6;
/** 가루 한 무더기의 조각 수 */
const CURLS = 16;

const radiusOf = (zone: Zone): number => (zone.shape.type === 'circle' ? zone.shape.radius : 0);

/** 흰 고무에 남색 종이띠. 모래 지우개는 아래쪽 반이 푸른 잿빛의 거친 고무다. */
function paintRubber(pen: Pen, width: number, sand: boolean): void {
  const height = width * 0.54;
  const [left, top] = [-width / 2, -height / 2];
  const body = (): void => {
    pen.beginPath();
    pen.roundRect(left, top, width, height, height * 0.28);
  };
  pen.fillStyle = COLOR.paperBright;
  body();
  pen.fill();
  if (sand) {
    pen.save();
    body();
    pen.clip();
    pen.fillStyle = COLOR.steel;
    pen.fillRect(width * 0.14, top, width, height);
    pen.fillStyle = COLOR.ink;
    for (let dot = 0; dot < 9; dot += 1) {
      const x = width * (0.3 + jitter(dot) * 0.14);
      pen.fillRect(x, jitter(dot + 9) * height * 0.4, 1.4, 1.4);
    }
    pen.restore();
  }
  const band = width * 0.44;
  pen.fillStyle = COLOR.ink;
  pen.fillRect(-band * 0.62, top, band, height);
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 1.4;
  pen.beginPath();
  pen.moveTo(-band * 0.62, top + height * 0.72);
  pen.lineTo(band * 0.38, top + height * 0.72);
  pen.stroke();
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2;
  body();
  pen.stroke();
}

/** 문지르는 자리: 피해 범위의 옅은 점선과 비빈 자국 몇 줄 */
function drawPatch(scene: Scene, zone: Zone, alpha: number): void {
  const { pen } = scene;
  const radius = radiusOf(zone);
  const at = between(zone, scene.alpha);
  const frame = boilFrame(scene, zone.id);
  pen.save();
  pen.translate(at.x, at.y);
  pen.globalAlpha = 0.75 * alpha;
  pen.fillStyle = grain(pen, COLOR.mineSoft, 0.3);
  pen.beginPath();
  traceSketchRing(pen, radius, frame);
  pen.fill();
  // 지우개에 끌린 자국
  pen.globalAlpha = 0.5 * alpha;
  pen.fillStyle = grain(pen, COLOR.inkSoft, 0.35);
  pen.beginPath();
  for (const row of [-1, -0.75, 0, 0.3, 1]) {
    const y = radius * (0.18 + row * 0.24);
    const half = radius * (0.5 - Math.abs(row) * 0.12);
    const shift = jitter(zone.id + row) * radius * 0.12;
    traceStroke(
      pen,
      [
        { x: shift - half, y: y + 2 },
        { x: shift, y },
        { x: shift + half, y: y - 2 },
      ],
      1.3,
    );
  }
  pen.fill();
  pen.restore();
}

export function drawRubber(scene: Scene, zone: Zone, evolution: Branch | null): void {
  const radius = radiusOf(zone);
  if (!isVisible(scene, zone, radius + 30)) return;
  const { pen, sprites } = scene;
  const rubbing = zone.memory.rubbing === 1;
  const sand = evolution === 'B' && zone.memory.sand === 1;
  const alpha = Math.min(1, zone.life / FADE);
  const at = between(zone, scene.alpha);
  const calm = scene.settings.reducedEffects;
  const clock = sand ? scene.state.time : zone.lifeTotal - zone.life;
  const swing = rubbing && !calm ? Math.sin(clock * RUBS * TURN) : 0;
  const width = Math.round(radius * (sand ? 1.2 : 1.15));
  const aim = Math.atan2((zone.memory.ty ?? at.y) - at.y, (zone.memory.tx ?? at.x) - at.x);
  pen.globalAlpha = alpha;
  blit(
    pen,
    sprites,
    { x: at.x + swing * radius * SWING, y: at.y },
    {
      key: `rubber:${width}:${sand}`,
      size: width + 10,
      angle: rubbing || sand || calm ? TILT + swing * 0.12 : aim,
      bend: bendOf(width / 2),
      boil: { frame: boilFrame(scene, zone.id), reach: width / 2 },
      paint: (brush) => paintRubber(brush, width, sand),
    },
  );
  pen.globalAlpha = 1;
}

/** 문지르는 동안 바닥에 남는 것 */
export function drawRubPatch(scene: Scene, zone: Zone): void {
  if (zone.memory.rubbing !== 1 || !isVisible(scene, zone, radiusOf(zone) + 10)) return;
  drawPatch(scene, zone, Math.min(1, zone.life / FADE));
}

/** 가루: 말린 조각들과 아주 작은 부스러기. 장마다 구워 둔다. */
function paintCurls(pen: Pen, radius: number, frame: number): void {
  pen.globalAlpha = 0.9;
  for (let index = 0; index < CURLS; index += 1) {
    const angle = ((index + jitter(index) * 0.4) / CURLS) * TURN * 3;
    const reach = radius * 0.86 * Math.sqrt((index + 0.6) / CURLS);
    const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    pen.save();
    pen.translate(x, y);
    pen.rotate(jitter(index + 11) * Math.PI + jitter(index + frame * 5) * 0.06);
    const size = 0.85 + jitter(index + 4) * 0.15;
    pen.scale(size, size);
    paintCrumb(pen, index, frame);
    pen.restore();
    pen.fillStyle = CRUMB_LINE;
    pen.fillRect(x + jitter(index + 21) * 9, y + jitter(index + 33) * 9, 1.6, 1.4);
  }
}

export function drawCrumbs(scene: Scene, zone: Zone): void {
  const radius = Math.round(radiusOf(zone));
  if (!isVisible(scene, zone, radius + 10)) return;
  const { pen, sprites } = scene;
  const frame = boilFrame(scene, zone.id);
  pen.globalAlpha = Math.min(1, zone.life / DUST_FADE);
  blit(pen, sprites, zone, {
    key: `crumbs:${radius}:${frame}`,
    size: radius * 2 + 8,
    paint: (brush) => paintCurls(brush, radius, frame),
  });
  pen.globalAlpha = 1;
}
