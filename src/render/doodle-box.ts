/** 낙서 상자: 바닥의 상자와 남은 시간의 고리, 열린 상자, 화면 밖 화살표. */
import { BOX } from '../data/events.ts';
import { VIEW } from '../data/rules.ts';
import type { DoodleBox, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { edgePoint } from './boss-arrows.ts';
import { COLOR, penFont } from './palette.ts';
import { traceStroke, wobbledLine } from './pen-shapes.ts';
import { bendOf } from './pen-sprite.ts';
import { isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { TURN, line, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

/** 상자 그림이 차지하는 반지름 */
const REACH = 24;
/** 남은 시간 고리의 반지름 */
const RING = 38;
const FADE_IN = 0.35;
const FADE_OUT = 0.5;
/** 열린 상자가 남아 있는 시간과 사라지기 시작하는 때(초) */
const OPENED = 1.2;
const OPENED_FADE = 0.4;
const HINT = '감싸면 열린다';
/** 열린 상자는 나온 아이템 아래에 보이게 내려 그린다(px). */
const DROPPED = 24;

export interface Opened extends Point {
  age: number;
}

export function advanceOpened(opened: Opened[], dt: number): Opened[] {
  for (const box of opened) box.age += dt;
  return opened.filter((box) => box.age < OPENED);
}

/** 상자의 몸: 골판지 네모에 물음표 */
function paintBody(pen: Pen): void {
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2;
  pen.fillStyle = COLOR.wood;
  pen.beginPath();
  pen.roundRect(-17, -6, 34, 22, 3);
  pen.fill();
  pen.stroke();
  wobblyCircle(pen, 7, 0.08, 5);
  pen.lineWidth = 1.4;
  pen.stroke();
  pen.fillStyle = COLOR.ink;
  pen.font = `700 12px ${penFont(0)}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('?', 0, 0.5);
}

function paintLid(pen: Pen): void {
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2;
  pen.fillStyle = COLOR.wood;
  pen.beginPath();
  pen.roundRect(-20, -4.5, 40, 9, 2);
  pen.fill();
  pen.stroke();
  line(pen, -4, 0, 4, 0);
}

function paintClosed(pen: Pen): void {
  pen.save();
  pen.translate(0, 2);
  paintBody(pen);
  pen.restore();
  pen.translate(0, -8);
  paintLid(pen);
}

/** 뚜껑이 들리고 안이 보인다. */
function paintOpened(pen: Pen): void {
  pen.save();
  pen.translate(0, 2);
  paintBody(pen);
  pen.fillStyle = COLOR.tape;
  pen.beginPath();
  pen.rect(-16, -6, 32, 5);
  pen.fill();
  pen.stroke();
  pen.restore();
  pen.translate(-2, -15);
  pen.rotate(-0.14);
  paintLid(pen);
}

function stampBox(scene: Scene, opened: boolean): void {
  stamp(scene.pen, scene.sprites, {
    key: opened ? 'box:open' : 'box:closed',
    size: REACH * 2 + 10,
    bend: bendOf(REACH) / 2,
    boil: { frame: boilFrame(scene), reach: REACH },
    paint: opened ? paintOpened : paintClosed,
  });
}

function drawShadow(pen: Pen): void {
  pen.save();
  pen.globalAlpha *= 0.22;
  pen.fillStyle = COLOR.inkSoft;
  pen.beginPath();
  pen.ellipse(0, 18, 24, 6, 0, 0, TURN);
  pen.fill();
  pen.restore();
}

/** 남은 시간만큼의 점선 고리. 12시에서 시작해 줄어든다. */
function drawTimer(pen: Pen, left: number): void {
  pen.strokeStyle = COLOR.mine;
  pen.lineWidth = 2;
  pen.setLineDash([11, 8]);
  pen.beginPath();
  pen.arc(0, 0, RING, -TURN / 4, -TURN / 4 + TURN * (left / BOX.life));
  pen.stroke();
  pen.setLineDash([]);
}

/** 이 판의 첫 상자에만 쓴다. */
function drawHint(scene: Scene): void {
  const { pen } = scene;
  pen.font = `700 20px ${penFont(boilFrame(scene))}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 5;
  pen.strokeText(HINT, 0, -RING - 14);
  pen.fillStyle = COLOR.mine;
  pen.fillText(HINT, 0, -RING - 14);
}

function drawBox(scene: Scene, box: DoodleBox): void {
  const { pen, state } = scene;
  const shown = Math.min(1, (BOX.life - box.left) / FADE_IN, box.left / FADE_OUT);
  pen.save();
  pen.translate(box.x, box.y);
  pen.globalAlpha = Math.max(0, shown);
  drawShadow(pen);
  drawTimer(pen, box.left);
  stampBox(scene, false);
  if (state.director.boxed === 1) drawHint(scene);
  pen.restore();
}

export function drawBoxes(scene: Scene): void {
  for (const box of scene.state.boxes) {
    if (isVisible(scene, box, RING + 30)) drawBox(scene, box);
  }
}

/** 열린 상자. 위로 두 획이 튀고 옅어지며 사라진다. */
export function drawOpened(scene: Scene, opened: readonly Opened[]): void {
  const { pen } = scene;
  for (const box of opened) {
    pen.save();
    pen.translate(box.x, box.y + DROPPED);
    pen.globalAlpha = Math.min(1, (OPENED - box.age) / OPENED_FADE);
    drawShadow(pen);
    stampBox(scene, true);
    if (!scene.settings.reducedEffects && box.age < 0.45) {
      const out = box.age * 16;
      pen.strokeStyle = COLOR.inkSoft;
      pen.lineWidth = 2;
      for (const side of [-1, 1]) {
        line(pen, side * (20 + out), -40 - out, side * (27 + out), -48 - out);
      }
    }
    pen.restore();
  }
}

/** 화면 밖의 상자 쪽에 작은 화살표. 화면 좌표에 그린다. */
export function drawBoxArrows(scene: Scene): void {
  const { pen, camera } = scene;
  const frame = boilFrame(scene);
  for (const box of scene.state.boxes) {
    const [dx, dy] = [box.x - camera.x, box.y - camera.y];
    if (Math.abs(dx) < VIEW.width / 2 && Math.abs(dy) < VIEW.height / 2) continue;
    const at = edgePoint(dx, dy);
    pen.save();
    pen.translate(at.x, at.y);
    pen.rotate(Math.atan2(dy, dx));
    pen.fillStyle = COLOR.mine;
    pen.beginPath();
    for (const wing of [-1, 1]) {
      traceStroke(pen, wobbledLine({ x: 2, y: wing * 9 }, { x: 14, y: 0 }, frame), 3);
    }
    traceStroke(pen, wobbledLine({ x: -8, y: 0 }, { x: 12, y: 0 }, frame), 3);
    pen.fill();
    pen.restore();
  }
}
